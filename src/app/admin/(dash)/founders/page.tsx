import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { FounderEditor } from "@/components/admin/FounderEditor";

export const metadata = { title: "Founders" };

export default async function FoundersAdmin() {
  const admin = await requireAdminPage("manageFounders");
  const showPrivate = can(admin.role, "viewFounderPrivate");
  const founders = await prisma.founderProfile.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, roleTitle: true, bio: true, funFact: true, favourite: true, photoUrl: true, isVisible: true, sortOrder: true, phone: showPrivate, privateEmail: showPrivate },
  });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Founders</h1>
      <p className="text-sm text-cocoa/60">Public profile cards for the “Meet the Society” section. {showPrivate ? "Phone numbers and private emails are visible to owners only and never shown on the website." : "Private contact details are restricted to owners."}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {founders.map((f) => <FounderEditor key={f.id} founder={{ ...f, phone: f.phone ?? null, privateEmail: f.privateEmail ?? null }} showPrivate={showPrivate} />)}
      </div>
    </div>
  );
}
