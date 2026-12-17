export function RmsAuthLayout({ children }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F8FB] sm:px-4 sm:py-6">
      <div className="flex min-h-screen w-full max-w-[460px] flex-col justify-between overflow-hidden bg-white sm:min-h-[780px] sm:rounded-3xl sm:border sm:border-[#E5E9F2] sm:shadow-xl">
        {/* Top Band: Satin Champagne Gold Gradient -> Pure White */}
        <header
          className="px-6 pt-6 pb-4 text-center"
          style={{
            background:
              'linear-gradient(180deg, #D9BA7C 0%, #EFE0BE 48%, #FFFFFF 100%)',
          }}
        >
          <div className="mx-auto flex max-w-sm flex-col items-center">
            <img
              src="/rms-logo.png"
              alt="RMS World School Crest"
              className="h-28 w-auto drop-shadow-md"
            />
            <div className="mt-2.5 w-full border-t border-b border-[#C5A059]/75 py-1.5">
              <h1 className="font-serif text-xl font-extrabold tracking-wide text-[#0B2545] sm:text-2xl">
                RMS WORLD SCHOOL
              </h1>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B2545]/85">
                RMS Group of Institutions
              </p>
            </div>
            <p className="mt-2 text-xs italic text-[#334155]">
              &ldquo;We Prepare Students For Life, Not Just For Tests.&rdquo;
            </p>
          </div>
        </header>

        {/* Middle Band: Pure Crisp White Form Content */}
        <main className="flex-1 bg-white px-6 py-4 sm:px-8">{children}</main>

        {/* Bottom Band: Pure White -> Satin Champagne Gold Institutional Banner */}
        <footer
          className="px-5 pt-4 pb-6 text-center"
          style={{
            background:
              'linear-gradient(180deg, #FFFFFF 0%, #F2E4C5 52%, #D9BA7C 100%)',
          }}
        >
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B2545]">
            RMS GROUP OF INSTITUTIONS
          </p>

          <div className="mt-1.5 flex items-center justify-center gap-2">
            <span className="text-lg font-black tracking-tight text-[#0B2545] sm:text-xl">
              CBSE AFFILIATED
            </span>
            <span className="rounded-md border border-[#85662D]/50 bg-[#FFFFFF]/85 px-2 py-0.5 text-[11px] font-extrabold text-[#85662D] shadow-2xs">
              AFF. NO. 530672
            </span>
          </div>

          <div className="mx-auto mt-2 inline-block rounded-lg bg-[#0B2545] px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-[#E3C68A] shadow-xs">
            SCHOOL + COACHING IN A SINGLE FEE
          </div>

          <div className="mx-auto mt-2.5 rounded-lg border border-[#85662D]/60 bg-white/50 px-3 py-1.5 text-[10px] font-semibold text-[#0B2545]">
            Rewari (Sec. 4) • Sulkha • Dharuhera | Admissions Open 2027-28 (Nursery to XII)
          </div>
        </footer>
      </div>
    </div>
  );
}
