// Lưới chắn lỗi vẽ giao diện: thay màn hình trắng bằng màn báo lỗi của từng app.
import { Component, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  /** Màn thay thế khi phần bên trong hỏng. */
  fallback: ReactNode;
  children: ReactNode;
}

/** React chỉ cho bắt lỗi vẽ bằng component dạng lớp. Lỗi trong thao tác (gọi API, bấm nút) do từng màn tự xử lý. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
