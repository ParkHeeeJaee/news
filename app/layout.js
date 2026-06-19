import './globals.css';

export const metadata = {
  title: '연예 뉴스 낚시성 필터',
  description: 'AI 기반 연예 뉴스 낚시성 제목 실시간 판별 서비스',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
