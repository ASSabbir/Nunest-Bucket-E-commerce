"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CouponBox } from "@/components/storefront/CouponBox";
import { Steps } from "@/components/storefront/Steps";
import { OrderSummary } from "@/components/storefront/OrderSummary";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { useLocations } from "@/hooks/useCatalog";
import { useCartSummary } from "@/hooks/useCartSummary";
import { useHydrated } from "@/hooks/useHydrated";
import { getZoneLabel } from "@/lib/delivery";
import { checkoutSchema, type CheckoutForm } from "@/lib/validation";
import { customersService } from "@/services/modules/customers.service";
import { deliveryService } from "@/services/modules/delivery.service";
import { ordersService } from "@/services/modules/orders.service";
import { useAuth } from "@/store/auth";
import { useCart } from "@/store/cart";

export default function CheckoutPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const hydrated = useHydrated();
  const clearCart = useCart((s) => s.clear);
  const customerId = useAuth((s) => s.customerId);
  const submitting = useRef(false); // blocks a second click before React re-renders
  const attemptKey = useRef(crypto.randomUUID().replace(/-/g, "")); // one key per checkout visit: a retry can never create a second order

  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { fullName: "", phone: "", email: "", divisionId: "", districtId: "", upazilaId: "", area: "", fullAddress: "", postalCode: "", instructions: "", saveAddress: false },
  });
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = form;

  // Cascading location dropdowns: parent change resets children.
  const { data: locations } = useLocations();
  const divisionId = watch("divisionId");
  const districtId = watch("districtId");
  const upazilaId = watch("upazilaId");
  const districts = locations?.divisions.find((d) => d.id === divisionId)?.districts ?? [];
  const upazilas = (districtId && locations?.upazilas[districtId]) || [];

  // Delivery fee comes from the explicit zone mapping, never from the district name alone.
  const quote = districtId && upazilaId ? deliveryService.quote(districtId, upazilaId) : null;
  const summary = useCartSummary(quote?.fee ?? null);

  // Signed-in customers get their details (and saved addresses) pre-filled.
  const { data: customer } = useQuery({
    queryKey: ["customers", customerId], queryFn: () => customersService.getById(customerId!), enabled: Boolean(customerId),
  });
  useEffect(() => {
    if (customer) reset((v) => ({ ...v, fullName: customer.name, phone: customer.phone, email: customer.email ?? "" }));
  }, [customer, reset]);

  const placeOrder = useMutation({
    mutationFn: (vars: Parameters<typeof ordersService.place>[0]) => ordersService.place(vars, attemptKey.current),
    onSuccess: (order) => {
      clearCart();
      qc.invalidateQueries();
      router.push(`/order-success/${order.id}`);
    },
    onError: (e: Error) => { submitting.current = false; toast.error(e.message); },
  });

  const onSubmit = (v: CheckoutForm) => {
    if (submitting.current || !locations) return;
    submitting.current = true;
    const division = locations.divisions.find((d) => d.id === v.divisionId)!;
    placeOrder.mutate({
      customer: { fullName: v.fullName, phone: v.phone, email: v.email || undefined },
      address: {
        divisionId: v.divisionId, divisionName: division.name,
        districtId: v.districtId, districtName: division.districts.find((d) => d.id === v.districtId)!.name,
        upazilaId: v.upazilaId, upazilaName: locations.upazilas[v.districtId].find((u) => u.id === v.upazilaId)!.name,
        area: v.area, fullAddress: v.fullAddress, postalCode: v.postalCode || undefined, instructions: v.instructions || undefined,
      },
      items: summary.items.map((i) => ({
        productId: i.productId, categoryId: i.categoryId, name: i.name, image: i.image,
        quantity: i.quantity, unitPrice: i.unitPrice, selectedVariants: i.variants,
      })),
      couponCode: summary.couponResult?.ok ? summary.couponCode : null,
      saveAddress: Boolean(customerId && v.saveAddress),
    });
  };

  if (!hydrated) return <div className="container-page py-10"><Skeleton className="h-96" /></div>;
  if (summary.items.length === 0) return <EmptyState title="Nothing to check out yet" text="Your bag is empty." href="/shop" cta="Browse products" />;

  const err = (name: keyof CheckoutForm) => errors[name] && <p className="field-error" role="alert">{errors[name]?.message as string}</p>;

  return (
    <div className="container-page py-10 pb-20">
      <h1 className="display text-5xl">Checkout</h1>
      <Steps current={2} />
      <p className="mt-2 text-sm text-muted">No account needed. {!customerId && <Link href="/account" className="underline">Sign in</Link>} to fill this in faster.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-lg font-bold">Your details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" autoComplete="name" className="input" {...register("fullName")} />{err("fullName")}</div>
              <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" className="input" {...register("phone")} />{err("phone")}</div>
              <div className="sm:col-span-2"><label className="label" htmlFor="email">Email (optional)</label><input id="email" type="email" autoComplete="email" className="input" {...register("email")} />{err("email")}</div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold">Delivery address</h2>
            {customer && customer.addresses.length > 0 && (
              <div>
                <label className="label" htmlFor="saved">Use a saved address</label>
                <select id="saved" className="input" defaultValue="" onChange={(e) => {
                  const a = customer.addresses[Number(e.target.value)];
                  if (!a) return;
                  setValue("divisionId", a.divisionId); setValue("districtId", a.districtId); setValue("upazilaId", a.upazilaId);
                  setValue("area", a.area); setValue("fullAddress", a.fullAddress);
                }}>
                  <option value="">Choose…</option>
                  {customer.addresses.map((a, i) => <option key={i} value={i}>{a.area}, {a.upazilaName}</option>)}
                </select>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="divisionId">Division</label>
                <select id="divisionId" className="input" {...register("divisionId", { onChange: () => { setValue("districtId", ""); setValue("upazilaId", ""); } })}>
                  <option value="">Select</option>{locations?.divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>{err("divisionId")}
              </div>
              <div>
                <label className="label" htmlFor="districtId">District</label>
                <select id="districtId" className="input" disabled={!divisionId} {...register("districtId", { onChange: () => setValue("upazilaId", "") })}>
                  <option value="">Select</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>{err("districtId")}
              </div>
              <div>
                <label className="label" htmlFor="upazilaId">Upazila / Thana</label>
                <select id="upazilaId" className="input" disabled={!districtId} {...register("upazilaId")}>
                  <option value="">Select</option>{upazilas.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>{err("upazilaId")}
              </div>
              <div className="sm:col-span-2"><label className="label" htmlFor="area">Area / Village</label><input id="area" className="input" {...register("area")} />{err("area")}</div>
              <div><label className="label" htmlFor="postalCode">Postal code (optional)</label><input id="postalCode" inputMode="numeric" className="input" {...register("postalCode")} /></div>
              <div className="sm:col-span-3"><label className="label" htmlFor="fullAddress">Full address</label><input id="fullAddress" autoComplete="street-address" placeholder="House, road, landmark" className="input" {...register("fullAddress")} />{err("fullAddress")}</div>
              <div className="sm:col-span-3"><label className="label" htmlFor="instructions">Delivery notes (optional)</label><textarea id="instructions" rows={2} className="input py-3" {...register("instructions")} /></div>
            </div>
            {quote && <p className="text-sm text-muted">Delivery zone: <b className="text-foreground">{getZoneLabel(quote.zone)}</b></p>}
            {customerId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" {...register("saveAddress")} /> Save this address to my account</label>}
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold">Payment</h2>
            <div className="card flex items-center gap-3 border-foreground p-4 text-sm"><span className="grid h-5 w-5 place-items-center rounded-full border-4 border-foreground" /> <div><b>Cash on delivery</b><p className="text-muted">Pay the courier when you receive your order.</p></div></div>
          </section>
        </div>

        <OrderSummary s={summary}>
          <CouponBox summary={summary} />
          <button type="submit" className="btn-primary w-full" disabled={placeOrder.isPending}>{placeOrder.isPending ? "Placing order…" : "Place order"}</button>
          <p className="text-center text-xs text-muted">The final total is confirmed by our server when you place the order.</p>
        </OrderSummary>
      </form>
    </div>
  );
}