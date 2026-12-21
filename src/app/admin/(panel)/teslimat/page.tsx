import { DeliveryManager } from "@/components/admin/DeliveryManager";
import { PageTitle } from "@/components/admin/ui";
import { getSchedule, listSlots, listZones } from "@/lib/delivery/service";

export const metadata = { title: "Teslimat" };

export default async function DeliveryPage() {
  const [zones, slots, schedule] = await Promise.all([listZones(false), listSlots(false), getSchedule()]);
  return (
    <>
      <PageTitle title="Teslimat" description="Teslimat bölgeleri ve ücretleri, saat aralıkları, sipariş sınırları ve kapalı günler. Değişiklikler sitede hemen geçerli olur." />
      <DeliveryManager zones={zones} slots={slots} schedule={schedule} />
    </>
  );
}
