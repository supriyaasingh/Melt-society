import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Panel, Pill } from "@/components/admin/Stat";
import { StatusSelect } from "@/components/admin/StatusSelect";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("viewOrders");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const o = await prisma.order.findUnique({ where: { id }, include: { items: true, payments: { orderBy: { createdAt: "desc" } } } });
  if (!o) notFound();
  return (
    <div className="space-y-5">
      <Link href="/admin/orders" className="text-sm underline">← Orders</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{o.orderNumber}</h1>
        <Pill value={o.status} /><Pill value={o.paymentStatus} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="Items" className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-cocoa/50"><tr><th>Product</th><th>Qty</th><th className="text-right">Unit</th><th className="text-right">Total</th></tr></thead>
            <tbody>{o.items.map((i) => (<tr key={i.id} className="border-t border-cocoa/5"><td className="py-2">{i.productName} <span className="text-cocoa/50">({i.variantName})</span></td><td>{i.quantity}</td><td className="text-right">{formatINR(i.unitPricePaise)}</td><td className="text-right">{formatINR(i.lineTotalPaise)}</td></tr>))}</tbody>
          </table>
          <div className="mt-3 space-y-1 border-t border-cocoa/10 pt-3 text-right text-sm">
            <p>Subtotal {formatINR(o.subtotalPaise)}</p><p>Shipping {formatINR(o.shippingPaise)}</p><p className="text-lg font-bold">Total {formatINR(o.totalPaise)}</p>
          </div>
        </Panel>
        <Panel title="Update">
          <div className="space-y-3 text-sm">
            <p>Order status<br /><StatusSelect label="Order status" url={`/api/admin/orders/${o.id}`} field="status" value={o.status} options={["PENDING", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"]} /></p>
            <p>Payment status<br /><StatusSelect label="Payment status" url={`/api/admin/orders/${o.id}`} field="paymentStatus" value={o.paymentStatus} options={["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"]} /></p>
            <p className="text-xs text-cocoa/50">Cancelling returns items to stock. Online payments are marked paid automatically only after Razorpay verification; set manually only for COD / bank transfers you have confirmed.</p>
          </div>
        </Panel>
        <Panel title="Customer">
          <dl className="space-y-1 text-sm">
            <dt className="text-cocoa/50">Name</dt><dd>{o.customerName}</dd>
            <dt className="text-cocoa/50">Email</dt><dd><a className="underline" href={`mailto:${o.customerEmail}`}>{o.customerEmail}</a></dd>
            <dt className="text-cocoa/50">Phone</dt><dd><a className="underline" href={`tel:${o.customerPhone}`}>{o.customerPhone}</a></dd>
          </dl>
        </Panel>
        <Panel title="Delivery address">
          <p className="text-sm">{o.addressLine1}{o.addressLine2 && <><br />{o.addressLine2}</>}<br />{o.city}, {o.state} {o.pincode}</p>
          {o.notes && <p className="mt-3 rounded-xl bg-berry/15 p-3 text-sm"><strong>Notes:</strong> {o.notes}</p>}
        </Panel>
        <Panel title="Payments">
          <ul className="space-y-2 text-sm">{o.payments.map((p) => (
            <li key={p.id}><Pill value={p.status} /> {p.method} · {formatINR(p.amountPaise)}{p.providerPaymentId && <div className="text-xs text-cocoa/50">Ref {p.providerPaymentId}</div>}{p.failureReason && <div className="text-xs text-rose-700">{p.failureReason}</div>}</li>
          ))}</ul>
          <p className="mt-3 text-xs text-cocoa/50">Placed {o.createdAt.toLocaleString("en-IN")}</p>
        </Panel>
      </div>
    </div>
  );
}
