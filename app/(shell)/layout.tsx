/**
 * Temporary app shell screens (Foundation, M1): sign-in with phone + code and a home page
 * with the preset / theme / font switches. The UI agent replaces this whole folder with the
 * real screens in app/(main)/ (delete app/(shell)/ in the same commit to avoid route clashes).
 * Texts are inline here only because lib/copy/pl.ts doesn't exist yet.
 */
export default function ShellLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#tresc"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-background focus:p-3"
      >
        Przejdź do treści
      </a>
      <main id="tresc" className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-8">
        {children}
      </main>
    </>
  );
}
