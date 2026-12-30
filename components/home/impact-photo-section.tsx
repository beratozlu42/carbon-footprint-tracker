import Image from "next/image";

const stories = [
  {
    image: "/home/jumb1.jpg",
    alt: "Aerial view of a dry creek winding through a wooded landscape",
    label: "Measure",
  },
  {
    image: "/home/jumb2.jpg",
    alt: "A tractor working through rows of crops",
    label: "Track",
  },
  {
    image: "/home/jumb3.jpg",
    alt: "Aerial view of a green and golden crop field",
    label: "Reduce",
  },
  {
    image: "/home/jumb4.jpg",
    alt: "A road crossing a dry, open landscape",
    label: "Save",
  },
  {
    image: "/home/jumb5.jpg",
    alt: "Busy roads and traffic seen from above",
    label: "Repeat",
  },
];

export default function ImpactPhotoSection() {
  return (
    <section aria-label="Ways to make an impact" className="w-full">
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5">
        {stories.map((story) => (
          <article
            key={story.image}
            className="group relative aspect-square min-w-0 overflow-hidden bg-zinc-900 last:col-span-2 last:aspect-[2/1] sm:last:col-span-1 sm:last:aspect-square"
          >
            <Image
              src={story.image}
              alt={story.alt}
              fill
              sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 20vw"
              className="object-cover contrast-50 "
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/20"
            />
            <h2 className="absolute inset-0 grid place-items-center px-1 text-center text-2xl font-bold uppercase tracking-[0.08em] text-white drop-shadow-lg">
              {story.label}
            </h2>
          </article>
        ))}
      </div>
    </section>
  );
}
