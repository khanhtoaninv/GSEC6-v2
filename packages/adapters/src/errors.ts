/**
 * Dịch vụ không cho kết quả dùng được. API dừng tại đó: trạng thái bài không đổi, không tính là một lần làm,
 * không tự chuyển sang điểm giả lập (Kế hoạch v2 12.3.3).
 * `down` không gọi được · `timeout` quá giờ · `invalid` kết quả sai lược đồ · `refused` AI từ chối.
 */
export type ServiceFailure = 'down' | 'timeout' | 'invalid' | 'refused';

export class ServiceError extends Error {
  override name = 'ServiceError';
  constructor(
    readonly kind: ServiceFailure,
    readonly service: string,
  ) {
    super(`${service}: ${kind}`);
  }
}
