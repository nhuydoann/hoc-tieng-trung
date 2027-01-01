"use client";

import { Component, type ReactNode } from "react";
import s from "../game.module.css";

// Khi phần 3D gặp lỗi: hiện lời nhắn và nút quay lại, không để cả trang trắng
export default class Trouble extends Component<{ box: string; onExit?: () => void; children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) };
  }
  render() {
    if (this.state.message === null) return this.props.children;
    return (
      <div className={`${this.props.box} ${s.trouble}`} role="alert">
        <p><b>Chưa mở được phố 3D trên máy này.</b></p>
        <p>Bạn thử đóng bớt thẻ khác rồi vào lại. Nếu vẫn lỗi, chụp màn hình này gửi lại nhé.</p>
        <p className={s.detail}>{this.state.message}</p>
        <button className={s.start} onClick={this.props.onExit ?? (() => this.setState({ message: null }))}>{this.props.onExit ? "Quay lại" : "Thử lại"}</button>
      </div>
    );
  }
}
