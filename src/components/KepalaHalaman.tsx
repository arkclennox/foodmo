/** Label and large title on the left, a short introduction on the right. */
export function KepalaHalaman({ label, title, children }: { label: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col justify-between gap-x-12 gap-y-5 pb-9 pt-3 lg:flex-row lg:items-end">
      <div className="min-w-0">
        <p className="label-kecil mb-3">{label}</p>
        <h1 className={`judul-1 break-words ${title.length > 26 ? '!text-[clamp(46px,5.6vw,80px)]' : ''}`}>{title}</h1>
      </div>
      {children && <div className="max-w-[420px] flex-none text-lg leading-[1.6] text-redup">{children}</div>}
    </header>
  );
}
