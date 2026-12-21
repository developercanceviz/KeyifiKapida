import type { Metadata } from "next";
import { Clock, Instagram, MapPin, Navigation, Phone, Store } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { PageHeader } from "@/components/ui/primitives";
import { getSettings } from "@/lib/settings";
import { editorialImages } from "@/lib/editorial";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: "İletişim",
    description: `Keyf-i Kuruyemiş iletişim: WhatsApp ${s.whatsappDisplay}, Instagram ${s.instagram.handle}, ${s.shortAddress}.`,
    alternates: { canonical: "/iletisim" },
  };
}

export default async function ContactPage() {
  const business = await getSettings();
  const { address, shortAddress, shopPhotos } = business;
  const openingHours = business.openingHours.length ? business.openingHours : null;
  return (
    <>
      <PageHeader
        title="Bize Ulaşın"
        lead="Ürünler ve siparişler hakkında bize WhatsApp’tan yazabilir veya mağazamızı ziyaret edebilirsiniz."
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "İletişim" }]}
      />
      <div className="container-site section-y grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={whatsappUrl(business.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-primary">
              <WhatsAppIcon className="h-6 w-6" />
              WhatsApp’tan Yaz
            </a>
            {business.mapUrl && (
              <a href={business.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                <Navigation aria-hidden="true" className="h-5 w-5" />
                Yol Tarifi Al
              </a>
            )}
          </div>
          <p className="mt-3 text-sm text-ink-600">WhatsApp’ta düzenleyebileceğiniz hazır bir mesaj açılır.</p>

          <h2 className="mt-10 font-display text-2xl text-forest-900">İletişim Bilgileri</h2>
          <dl className="mt-4 divide-y divide-line rounded-card border border-line bg-white">
            <Row icon={<WhatsAppIcon className="h-6 w-6" />} label="WhatsApp">
              <a href={whatsappUrl(business.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center font-semibold text-forest-900 underline underline-offset-4">
                {business.whatsappDisplay}
              </a>
            </Row>
            {business.phone && (
              <Row icon={<Phone aria-hidden="true" className="h-5 w-5 text-gold-600" />} label="Telefon">
                <a href={`tel:${business.phone.tel}`} className="inline-flex min-h-[32px] items-center font-semibold text-forest-900 underline underline-offset-4">
                  {business.phone.display}
                </a>
              </Row>
            )}
            <Row icon={<Instagram aria-hidden="true" className="h-5 w-5 text-gold-600" />} label="Instagram">
              <a href={business.instagram.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center font-semibold text-forest-900 underline underline-offset-4">
                {business.instagram.handle}
              </a>
            </Row>
            <Row icon={<MapPin aria-hidden="true" className="h-5 w-5 text-gold-600" />} label="Adres">
              <address className="not-italic">
                {address.street && <>{address.street}, </>}
                {shortAddress}
              </address>
            </Row>
            {openingHours && (
              <Row icon={<Clock aria-hidden="true" className="h-5 w-5 text-gold-600" />} label="Çalışma Saatleri">
                <ul>
                  {openingHours.map((h) => (
                    <li key={h.days}>
                      {h.days}: {h.hours}
                    </li>
                  ))}
                </ul>
              </Row>
            )}
          </dl>
          {!openingHours && (
            <p className="mt-3 text-sm text-ink-600">Çalışma saatleri ve açık adres için WhatsApp’tan bize ulaşabilirsiniz.</p>
          )}
        </div>

        <div>
          {business.mapEmbedUrl ? (
            <iframe
              title={`Keyf-i Kuruyemiş konumu — ${shortAddress}`}
              src={business.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="aspect-[4/3] w-full rounded-panel border border-line"
            />
          ) : (
            <ImageSlot image={shopPhotos[0] ?? editorialImages.contact} icon={Store} tone="forest" sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-[4/3] w-full rounded-panel" />
          )}
        </div>
      </div>
    </>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 p-4">
      <span className="mt-0.5 flex w-6 shrink-0 justify-center">{icon}</span>
      <div>
        <dt className="text-sm text-ink-600">{label}</dt>
        <dd className="mt-0.5 text-ink-900">{children}</dd>
      </div>
    </div>
  );
}
