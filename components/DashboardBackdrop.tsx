export default function DashboardBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -left-40 -top-32 h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.08] blur-[100px]" />
      <div className="absolute -right-40 top-[18rem] h-[32rem] w-[32rem] rounded-full bg-yellow-600/[0.06] blur-[110px]" />
      <div className="absolute bottom-[-18rem] left-[28%] h-[30rem] w-[30rem] rounded-full bg-amber-200/[0.05] blur-[110px]" />
    </div>
  )
}
