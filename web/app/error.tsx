'use client';

export default function ErrorPage() {
  return (
    <>
      <h1>This page could not be loaded</h1>
      <p className="notice" role="alert">
        The data service did not respond. <a href="">Try again</a>
      </p>
    </>
  );
}
