import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { StatusSelect } from "@/components/admin/StatusSelect";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  await requireAdminPage("manageReviews");
  const reviews = await prisma.customerReview.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200, include: { product: { select: { name: true } } } });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Reviews</h1>
      <p className="text-sm text-cocoa/60">New reviews stay hidden until approved.</p>
      <div className="space-y-3">
        {reviews.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-cocoa/50">No reviews yet.</p>}
        {reviews.map((r) => (
          <article key={r.id} className="rounded-2xl bg-white p-4 ring-1 ring-cocoa/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm"><strong>{r.product.name}</strong> · <span className="text-caramel">{"★".repeat(r.rating)}</span> · {r.authorName} · <span className="text-cocoa/50">{r.createdAt.toLocaleDateString("en-IN")}</span></p>
              <StatusSelect label="Review status" url={`/api/admin/reviews/${r.id}`} field="status" value={r.status} options={["PENDING", "APPROVED", "REJECTED"]} />
            </div>
            {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line text-sm text-cocoa/80">{r.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
