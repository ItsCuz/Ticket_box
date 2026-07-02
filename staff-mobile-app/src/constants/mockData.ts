export const MOCK_USER_DATA = {
  id: "staff-seed-uuid-001",
  email: "staff@example.com",
  name: "Default Event Staff",
  concert_id: "concert-active-2026",
  role: "STAFF"
};

export const MOCK_ACCESS_TOKEN = "mock-jwt-token-string-for-offline-use";
export const MOCK_REFRESH_TOKEN = "mock-refresh-token-string-for-offline-use";

// Dữ liệu thống kê check-in ban đầu nếu cần hiển thị lên giao diện chính
export const MOCK_INITIAL_STATS = {
  total: 500,
  checkedIn: 120,
  pending: 380,
  checkInRate: "24%"
};