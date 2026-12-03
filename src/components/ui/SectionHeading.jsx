import { Reveal } from "./Reveal";

export function SectionHeading({ eyebrow, title, intro, center = false, as: Tag = "h2" }) {
  return (
    <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
      <Tag className="text-[2rem] leading-[1.1] sm:text-5xl">{title}</Tag>
      {intro && <p className={`mt-5 text-lg leading-relaxed text-muted ${center ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{intro}</p>}
    </Reveal>
  );
}
