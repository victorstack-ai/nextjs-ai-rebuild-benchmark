export const metadata = {
  title: "Benchmark Fixture",
  description: "Minimal fixture app for reproducible Next.js build benchmarking."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

