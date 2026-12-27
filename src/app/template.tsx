/** Each screen fades in. Only opacity, so sheets fixed to the window still work. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="h-full animate-fade">{children}</div>;
}
