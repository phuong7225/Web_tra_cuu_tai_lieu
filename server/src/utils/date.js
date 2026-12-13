// YYYY-MM-DD theo giờ của máy chủ (toISOString là UTC, lệch ngày trước 7h sáng ở VN)
const today = () => new Date().toLocaleDateString('sv-SE');

module.exports = { today };
