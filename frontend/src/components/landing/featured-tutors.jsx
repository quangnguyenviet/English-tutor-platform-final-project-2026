import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import TutorCard from "../guest/TutorCard";
import { apiGetPublicTutors } from "../../lib/tutorApi";
import { mapPublicTutor } from "../../lib/publicTutorMapper";

/** Ba gia sư đầu danh sách công khai; không tải được thì ẩn cả khối. */
export function FeaturedTutors() {
  const [tutors, setTutors] = useState([]);

  useEffect(() => {
    let active = true;
    apiGetPublicTutors({ page: 0, size: 3 })
      .then((result) => active && setTutors(result.items.map(mapPublicTutor)))
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (tutors.length === 0) return null;

  return (
    <section className="border-y border-border bg-card py-20">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 2xl:px-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Gia sư nổi bật</h2>
            <p className="mt-2 text-muted-foreground">Hồ sơ gia sư đã được xác minh trên EnglishPath.</p>
          </div>
          <Link to="/tutors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            Xem tất cả gia sư <ArrowRight size={15} />
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tutors.map((tutor, i) => <TutorCard key={tutor.id} tutor={tutor} index={i} />)}
        </div>
      </div>
    </section>
  );
}
export default FeaturedTutors;
