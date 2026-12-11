const env = require('../config/env');

const LIBRARY_RULES = `
QUY ĐỊNH THƯ VIỆN TRƯỜNG:
- Giờ mở cửa: Thứ 2 - Thứ 6 (07:30 - 20:00), Thứ 7 (08:00 - 17:00), Chủ nhật nghỉ.
- Hạn mức mượn: Tối đa ${env.maxBorrowBooks} cuốn cùng lúc (bao gồm cả sách đang chờ duyệt và đang mượn).
- Thời hạn mượn: ${env.borrowDays} ngày kể từ ngày nhận sách tại quầy.
- Gia hạn: Được gia hạn online 01 lần (thêm 7 ngày) trước khi quá hạn.
- Quy trình đặt mượn: Tra cứu sách trên OPAC -> Thêm vào giỏ đặt mượn -> Chọn ngày hẹn lấy -> Chờ thủ thư duyệt -> Mang thẻ sinh viên đến quầy nhận sách theo mã vị trí kệ.
`.trim();

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

async function searchBooksInDb(db, keyword) {
  const rows = await db.queryAll(
    `SELECT b.id, b.isbn, b.title, b.author, b.publish_year, b.shelf_location, b.available_copies, b.total_copies,
            c.code AS category_code, c.name AS category_name
     FROM books b
     JOIN categories c ON b.category_id = c.id
     ORDER BY b.available_copies DESC, b.id ASC`
  );

  const clean = normalizeText(keyword);
  if (!clean) {
    return rows.slice(0, 5);
  }

  const stopWords = new Set([
    'tim', 'sach', 'tai', 'lieu', 've', 'cho', 'minh', 'toi', 'co', 'khong', 'con', 'o', 'dau',
    'ke', 'nao', 'goi', 'y', 'muon', 'giup', 'thu', 'vien', 'hay', 'la', 'gi', 'nhung', 'cuon',
  ]);
  const tokens = clean.split(/\s+/).filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length === 0) {
    return rows.slice(0, 5);
  }

  const scored = rows
    .map((row) => {
      const hay = normalizeText(`${row.title} ${row.author} ${row.category_name} ${row.isbn}`);
      let score = 0;
      if (hay.includes(clean)) score += 5;
      for (const token of tokens) {
        if (hay.includes(token)) score += 1;
      }
      return { row, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 5).map((entry) => entry.row);
}

async function getUserBorrowsInDb(db, userId) {
  if (!userId) return [];
  return db.queryAll(
    `SELECT br.id, br.status, br.pickup_date, br.due_date, b.title
     FROM borrow_requests br
     JOIN borrow_items bi ON br.id = bi.borrow_request_id
     JOIN books b ON bi.book_id = b.id
     WHERE br.user_id = ? AND br.status IN ('pending', 'approved', 'borrowed')
     ORDER BY br.id DESC`,
    [userId]
  );
}

async function callGeminiWithTools({ db, userId, message }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const systemInstruction = {
    parts: [
      {
        text: `Bạn là Trợ lý AI Thư viện trường. Hãy trả lời ngắn gọn, lịch sự bằng tiếng Việt.
Chỉ sử dụng thông tin sách từ kết quả công cụ search_library_books (TUYỆT ĐỐI KHÔNG tự bịa tên sách, mã kệ hay số lượng).
Nếu không tìm thấy sách phù hợp trong thư viện, hãy nói rõ là hiện chưa có trong danh mục OPAC.
${LIBRARY_RULES}`,
      },
    ],
  };

  const tools = [
    {
      functionDeclarations: [
        {
          name: 'search_library_books',
          description: 'Tìm kiếm sách có thật trong cơ sở dữ liệu OPAC của thư viện theo từ khóa hoặc chủ đề.',
          parameters: {
            type: 'OBJECT',
            properties: {
              keyword: { type: 'STRING', description: 'Từ khóa tên sách, tác giả hoặc chủ đề cần tìm.' },
            },
            required: ['keyword'],
          },
        },
        {
          name: 'check_my_borrows',
          description: 'Kiểm tra danh sách sách đang đặt mượn hoặc đang mượn của người dùng hiện tại.',
          parameters: { type: 'OBJECT', properties: {} },
        },
      ],
    },
  ];

  const contents = [{ role: 'user', parts: [{ text: message }] }];
  let suggestedBooks = [];

  for (let step = 0; step < 3; step += 1) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction, contents, tools }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0]?.content;
    if (!candidate || !Array.isArray(candidate.parts)) {
      break;
    }

    contents.push(candidate);

    const fnPart = candidate.parts.find((p) => p.functionCall);
    if (!fnPart) {
      const textReply = candidate.parts.map((p) => p.text || '').join('').trim();
      return { reply: textReply || 'Xin lỗi, tôi chưa có câu trả lời phù hợp.', suggestedBooks, mode: 'gemini' };
    }

    const { name, args } = fnPart.functionCall;
    let toolResult;
    if (name === 'search_library_books') {
      const books = await searchBooksInDb(db, args?.keyword || message);
      suggestedBooks = books;
      toolResult = { books };
    } else if (name === 'check_my_borrows') {
      toolResult = {
        authenticated: Boolean(userId),
        borrows: await getUserBorrowsInDb(db, userId),
      };
    } else {
      toolResult = { error: 'Unknown tool' };
    }

    contents.push({
      role: 'user',
      parts: [
        {
          functionResponse: {
            name,
            response: toolResult,
          },
        },
      ],
    });
  }

  return null;
}

async function buildLocalReply(db, userId, message) {
  const norm = normalizeText(message);

  if (norm.includes('gio') && (norm.includes('mo cua') || norm.includes('lam viec'))) {
    return {
      reply:
        'Thư viện mở cửa Thứ 2 - Thứ 6 từ 07:30 đến 20:00, Thứ 7 từ 08:00 đến 17:00 (Chủ nhật nghỉ).',
      suggestedBooks: [],
      mode: 'local-rules',
    };
  }

  if (norm.includes('quy dinh') || norm.includes('han muc') || norm.includes('gia han') || norm.includes('bao nhieu cuon')) {
    return {
      reply: `Quy định mượn sách hiện hành:\n- Mượn tối đa ${env.maxBorrowBooks} cuốn cùng lúc trong ${env.borrowDays} ngày.\n- Được gia hạn online 01 lần (thêm 7 ngày) trước ngày hết hạn.\n- Bạn có thể đặt giữ chỗ trên OPAC rồi mang thẻ sinh viên đến quầy nhận sách.`,
      suggestedBooks: [],
      mode: 'local-rules',
    };
  }

  if ((norm.includes('dang muon') || norm.includes('phieu muon') || norm.includes('cua toi')) && !norm.includes('tim')) {
    if (!userId) {
      return {
        reply: 'Bạn vui lòng đăng nhập để tôi kiểm tra danh sách sách đang mượn hoặc phiếu đặt mượn của bạn nhé.',
        suggestedBooks: [],
        mode: 'local-rules',
      };
    }
    const borrows = await getUserBorrowsInDb(db, userId);
    if (borrows.length === 0) {
      return {
        reply: 'Hiện tại bạn chưa có phiếu đặt mượn hay cuốn sách nào đang mượn.',
        suggestedBooks: [],
        mode: 'local-db',
      };
    }
    const lines = borrows.map(
      (b) => `- ${b.title} (Trạng thái: ${b.status}${b.due_date ? `, hạn trả: ${b.due_date}` : ''})`
    );
    return {
      reply: `Danh sách tài liệu của bạn hiện tại:\n${lines.join('\n')}`,
      suggestedBooks: [],
      mode: 'local-db',
    };
  }

  const books = await searchBooksInDb(db, message);
  if (books.length === 0) {
    return {
      reply:
        'Hiện tại tôi chưa tìm thấy tài liệu nào khớp với từ khóa của bạn trong hệ thống OPAC. Bạn thử nhập tên môn học, tác giả hoặc chủ đề khác nhé.',
      suggestedBooks: [],
      mode: 'local-db',
    };
  }

  const lines = books.map(
    (b) =>
      `- ${b.title} (${b.author}) | Kệ: ${b.shelf_location} | ${
        b.available_copies > 0 ? `Còn ${b.available_copies}/${b.total_copies} cuốn` : 'Hiện đã hết bản sẵn sàng'
      }`
  );

  return {
    reply: `Tôi tìm thấy ${books.length} tài liệu phù hợp trong thư viện:\n${lines.join('\n')}`,
    suggestedBooks: books,
    mode: 'local-db',
  };
}

async function askChatbot({ db, userId, sessionId, message }) {
  await db.execute('INSERT INTO chat_logs (user_id, session_id, sender, message) VALUES (?, ?, ?, ?)', [
    userId || null,
    sessionId,
    'user',
    message,
  ]);

  let result = null;
  if (env.geminiApiKey) {
    try {
      result = await callGeminiWithTools({ db, userId, message });
    } catch (_err) {
      result = null;
    }
  }

  if (!result) {
    result = await buildLocalReply(db, userId, message);
  }

  const suggestedIds = JSON.stringify(result.suggestedBooks.map((b) => b.id));
  await db.execute(
    'INSERT INTO chat_logs (user_id, session_id, sender, message, suggested_book_ids) VALUES (?, ?, ?, ?, ?)',
    [userId || null, sessionId, 'bot', result.reply, suggestedIds]
  );

  return {
    session_id: sessionId,
    reply: result.reply,
    mode: result.mode,
    suggested_books: result.suggestedBooks,
  };
}

module.exports = { askChatbot };
