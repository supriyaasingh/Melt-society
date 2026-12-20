import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  await requireAdminPage("manageProducts");
  const categories = await prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return <div className="space-y-5"><h1 className="text-3xl font-semibold">New product</h1><ProductForm categories={categories} /></div>;
}
