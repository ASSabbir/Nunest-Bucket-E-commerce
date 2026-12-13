"use client";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { Steps } from "@/components/storefront/Steps";
import { Skeleton } from "@/components/ui/States";
import { formatTaka } from "@/lib/format";
import { getZoneLabel } from "@/lib/delivery";
import { ordersService } from "@/services/modules/orders.service";

export default function OrderSuccessPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = use(params);
  const { data: order, isLoading } = useQuery({ queryKey: ["orders", orderId], queryFn: () => ordersService.getById(orderId) });

  if (isLoading) return <div className="container-page py-16"><Skeleton className="mx-auto h-72 max-w-xl" /></div>;
  if (!order) return (
    <div className="container-page py-24 text-center"><h1 className="text-3xl font-extrabold">Order not found</h1>
      <p className="mt-2 text-muted">We could not load this order here. Use Track order with your order number and phone.</p><Link href="/shop" className="btn-primary mt-6">Back to shop</Link></div>
  );

  return (
    <div className="container-page py-14 pb-24">
      <div className="mx-auto max-w-xl text-center [&>ol]:justify-center">
        <Steps current={3} />
        <CheckCircle2 className="mx-auto mt-10 text-success" size={52} />
        <h1 className="mt-4 display text-5xl">Thank you, {order.customer.fullName.split(" ")[0]}.</h1>
        <p className="mt-2 text-muted">Your order is placed. Pay <b className="text-foreground">{formatTaka(order.total)}</b> in cash when it arrives.</p>
        <p className="mt-4 inline-block rounded-full bg-secondary px-4 py-2 text-sm">Order number: <b>{order.orderNumber}</b></p>
      </div>

      <div className="card mx-auto mt-10 max-w-xl space-y-5 p-6">
        <ul className="divide-y divide-border">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-4 py-3 text-sm">
              <span>{i.name} × {i.quantity}<br /><span className="text-xs text-muted">{Object.values(i.selectedVariants).join(" · ")}</span></span>
              <span>{formatTaka(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatTaka(order.subtotal)}</span></div>
          {order.couponDiscount > 0 && <div className="flex justify-between"><span className="text-muted">Coupon</span><span>-{formatTaka(order.couponDiscount)}</span></div>}
          <div className="flex justify-between"><span className="text-muted">Delivery ({getZoneLabel(order.zone)})</span><span>{formatTaka(order.deliveryFee)}</span></div>
          {order.freeDeliveryDiscount > 0 && <div className="flex justify-between"><span className="text-muted">Free delivery</span><span>-{formatTaka(order.freeDeliveryDiscount)}</span></div>}
          <div className="flex justify-between pt-2 text-base font-bold"><span>Total</span><span>{formatTaka(order.total)}</span></div>
        </div>
        <p className="text-sm text-muted">Delivering to {order.address.area}, {order.address.upazilaName}, {order.address.districtName}.</p>
        <p className="rounded-lg bg-secondary px-3 py-2 text-xs">We will call or message you on {order.customer.phone} to confirm your order.</p>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={`/track-order?order=${order.orderNumber}&phone=${order.customer.phone}`} className="btn-primary">Track this order</Link>
        <Link href="/shop" className="btn-outline">Keep shopping</Link>
      </div>
    </div>
  );
}