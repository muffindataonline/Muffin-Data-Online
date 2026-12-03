import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="py-28 sm:py-36">
      <div className="container-x max-w-2xl text-center">
        <p className="font-display text-[7rem] font-medium leading-none text-champagne">404</p>
        <h1 className="mt-4 text-4xl">This page couldn't be found.</h1>
        <p className="mt-4 text-lg text-muted">The link may be broken or the page may have moved.</p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Button to="/" arrow>Back to home</Button>
          <Button to="/sell-your-data" variant="ghost">Sell your data</Button>
        </div>
      </div>
    </section>
  );
}
