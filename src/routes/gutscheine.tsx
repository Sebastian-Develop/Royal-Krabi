import { createFileRoute } from "@tanstack/react-router";
import { ShopProductsPage } from "@/components/shop-products";
import { absoluteUrl, pageHead } from "@/lib/meta";
import { christmasPromotion, isChristmasPromotionActiveAt } from "@/lib/christmas-promotion";
import christmasShareImage from "@/assets/royal-krabi-christmas-share.jpg.asset.json";

export const Route = createFileRoute("/gutscheine")({
  head: () => {
    if (!isChristmasPromotionActiveAt(new Date())) return pageHead("Massagegutschein Offenbach | Royal Krabi", "Massagegutscheine für Thai-Massagen bei Royal Krabi in Offenbach-Bürgel. Kostenfreier DHL-Versand innerhalb Deutschlands oder Abholung im Studio.", "https://royalkrabi-thaimassage.de/gutscheine");
    const base = pageHead(christmasPromotion.seoTitle, christmasPromotion.seoDescription, "https://royalkrabi-thaimassage.de/gutscheine");
    return { ...base, meta: [...base.meta,
      { property: "og:image", content: absoluteUrl(christmasShareImage.url) },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Weihnachtliche Royal-Krabi-Gutscheine mit bordeauxroten Schleifen und goldenen Thai-Ornamenten" },
      { name: "twitter:image", content: absoluteUrl(christmasShareImage.url) },
    ] };
  },
  component: () => <ShopProductsPage kinds={["voucher"]} title="Massagegutschein Offenbach" intro="Schenken Sie Zeit, Ruhe und Wohlbefinden – für besondere Menschen." lead="Gutscheine für ausgewählte Massagen – ein Geschenk, das in Erinnerung bleibt."/>,
});
