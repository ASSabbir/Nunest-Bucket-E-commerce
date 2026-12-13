"""Regenerates the dummy JSON fixtures in src/data. Run: python3 scripts/generate-data.py"""
import json, random, re
from datetime import datetime, timedelta

random.seed(7)
OUT = "src/data"

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")

def dump(name, data):
    with open(f"{OUT}/{name}", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- locations
DIVISIONS = {
 "Dhaka": ["Dhaka","Faridpur","Gazipur","Gopalganj","Kishoreganj","Madaripur","Manikganj","Munshiganj","Narayanganj","Narsingdi","Rajbari","Shariatpur","Tangail"],
 "Chattogram": ["Bandarban","Brahmanbaria","Chandpur","Chattogram","Cox's Bazar","Cumilla","Feni","Khagrachhari","Lakshmipur","Noakhali","Rangamati"],
 "Rajshahi": ["Bogura","Joypurhat","Naogaon","Natore","Chapainawabganj","Pabna","Rajshahi","Sirajganj"],
 "Khulna": ["Bagerhat","Chuadanga","Jashore","Jhenaidah","Khulna","Kushtia","Magura","Meherpur","Narail","Satkhira"],
 "Barishal": ["Barguna","Barishal","Bhola","Jhalokathi","Patuakhali","Pirojpur"],
 "Sylhet": ["Habiganj","Moulvibazar","Sunamganj","Sylhet"],
 "Rangpur": ["Dinajpur","Gaibandha","Kurigram","Lalmonirhat","Nilphamari","Panchagarh","Rangpur","Thakurgaon"],
 "Mymensingh": ["Jamalpur","Mymensingh","Netrokona","Sherpur"],
}
DHAKA_CITY = ["Dhanmondi","Mohammadpur","Mirpur","Uttara","Gulshan","Banani","Motijheel","Tejgaon","Pallabi","Khilgaon","Badda","Rampura","Kafrul","Demra","Jatrabari","Lalbagh","Sutrapur","Hazaribagh","Kotwali","Shahbagh","Ramna","Cantonment","Bangshal","Adabor","Sabujbagh"]
# Starter upazila lists. Districts not listed get a "Sadar / Other" fallback.
# Replace with the full open dataset before launch (see README).
UPAZILAS = {
 "Dhaka": DHAKA_CITY + ["Savar","Keraniganj","Dhamrai","Dohar","Nawabganj"],
 "Gazipur": ["Gazipur Sadar","Tongi","Kaliakair","Kaliganj","Kapasia","Sreepur"],
 "Narayanganj": ["Narayanganj Sadar","Rupganj","Sonargaon","Araihazar","Bandar"],
 "Chattogram": ["Kotwali","Panchlaish","Pahartali","Double Mooring","Halishahar","Patenga","Sitakunda","Hathazari","Raozan"],
 "Cumilla": ["Cumilla Sadar","Daudkandi","Laksam","Chandina","Debidwar"],
 "Sylhet": ["Sylhet Sadar","Beanibazar","Companiganj","Jaintiapur","Golapganj"],
 "Rajshahi": ["Boalia","Motihar","Paba","Godagari","Bagmara"],
 "Khulna": ["Khulna Sadar","Sonadanga","Daulatpur","Khalishpur","Batiaghata"],
 "Barishal": ["Barishal Sadar","Bakerganj","Babuganj","Gournadi","Wazirpur"],
 "Rangpur": ["Rangpur Sadar","Mithapukur","Pirganj","Badarganj","Gangachara"],
 "Mymensingh": ["Mymensingh Sadar","Muktagachha","Trishal","Bhaluka","Phulpur"],
}
loc = {"divisions": [], "upazilas": {}}
for dname, dists in DIVISIONS.items():
    loc["divisions"].append({"id": slug(dname), "name": dname,
        "districts": [{"id": slug(d), "name": d} for d in dists]})
    for d in dists:
        names = UPAZILAS.get(d, [f"{d} Sadar", "Other upazila"])
        loc["upazilas"][slug(d)] = [{"id": slug(n), "name": n} for n in names]
dump("locations/bangladesh.json", loc)
assert sum(len(d["districts"]) for d in loc["divisions"]) == 64

# ---------------------------------------------------------------- categories
CATS = [
 ("cat-001","Socks","Everyday socks cut for comfort, fit and staying power.","art:sock:#171717:#E9E3D7"),
 ("cat-002","Watches","Clean dials and quiet straps for daily wear.","art:watch:#171717:#EFEAE0"),
 ("cat-003","Shoes","Sneakers and runners that work with everything.","art:shoe:#3B3A38:#E7E2D8"),
 ("cat-004","Accessories","Small leather goods and finishing touches.","art:wallet:#6B5436:#EDE7DB"),
 ("cat-005","Other Products","Gift wrap and extras to round off an order.","art:gift:#171717:#E8E5E0"),
]
categories = [{"id": i, "name": n, "slug": slug(n), "description": d, "image": img, "sortOrder": k+1,
  "active": True, "seo": {"title": f"{n} | Nunest Bucket", "description": d}} for k,(i,n,d,img) in enumerate(CATS)]
dump("categories.json", categories)

# ---------------------------------------------------------------- products
SOCK_COL = {"name":"Colour","options":["Black","Navy","Grey","Ivory"]}
P = [
 # name, cat, price, sale, kind, color, variants, flags(F,B,N,FD), stock, sold, desc
 ("Premium Cotton Socks","cat-001",350,299,"sock","#171717",[{"name":"Size","options":["Free Size"]},SOCK_COL],"FB",100,420,"Combed cotton with a soft cuff that stays up. Our everyday pair."),
 ("Everyday Ankle Socks (3 Pair)","cat-001",420,360,"sock","#8C8A86",[{"name":"Size","options":["S","M","L"]},{"name":"Colour","options":["Grey","White","Black"]}],"B",80,310,"Three low-cut pairs for sneakers and loafers."),
 ("Performance Sport Socks","cat-001",390,None,"sock","#2F5D50",[{"name":"Size","options":["S","M","L"]},{"name":"Colour","options":["Black","White"]}],"N",60,150,"Cushioned heel and breathable mesh for long runs."),
 ("Merino Wool Blend Crew","cat-001",650,549,"sock","#7A5C3E",[{"name":"Size","options":["M","L"]},{"name":"Colour","options":["Brown","Charcoal"]}],"F",45,95,"Warm in winter, never itchy. A merino and cotton blend."),
 ("Classic Striped Crew","cat-001",380,None,"sock","#1F2A44",[{"name":"Size","options":["Free Size"]},{"name":"Colour","options":["Navy","Maroon"]}],"NF",70,120,"Understated stripes in a mid-calf crew."),
 ("Gift Box: 5 Pair Socks Set","cat-001",1450,1190,"sock","#B99A72",[{"name":"Size","options":["Free Size"]}],"FB",30,210,"Five pairs in a keepsake box. Ready to give."),
 ("Minimal Steel Watch","cat-002",2490,1990,"watch","#171717",[{"name":"Model","options":["38 mm","42 mm"]},{"name":"Strap colour","options":["Black","Tan","Silver"]}],"FN",25,60,"Brushed steel case, sapphire-look glass and a quiet dial."),
 ("Classic Leather Strap Watch","cat-002",2990,None,"watch","#6B5436",[{"name":"Model","options":["40 mm"]},{"name":"Strap colour","options":["Brown","Black"]}],"B",18,88,"A dress watch with a hand-stitched leather strap."),
 ("Canvas Low-Top Sneakers","cat-003",1890,1590,"shoe","#3B3A38",[{"name":"Size","options":["39","40","41","42","43","44"]},{"name":"Colour","options":["White","Black"]}],"FB",40,175,"Soft canvas upper with a cushioned insole."),
 ("Everyday Runner","cat-003",2390,None,"shoe","#2F5D50",[{"name":"Size","options":["39","40","41","42","43","44"]},{"name":"Colour","options":["Green","Grey"]}],"N",35,70,"Lightweight runner built for city miles."),
 ("Leather Card Wallet","cat-004",790,650,"wallet","#6B5436",[{"name":"Colour","options":["Black","Brown"]}],"B",55,130,"Slim full-grain leather wallet with four card slots."),
 ("Gift Wrap & Card Set","cat-005",250,None,"gift","#171717",[],"",90,40,"Recycled wrap, ribbon and a handwritten-style card."),
]
BGS = ["#EDE7DA","#E6E1D6","#F1ECE2","#E9E3D7"]
NAMES = ["Rafiq H.","Nusrat J.","Tanvir A.","Farhana K.","Imran S.","Sadia R.","Mahin T."]
COMMENTS = ["Great quality for the price.","Fits well and feels premium.","Delivery was quick. Would order again.","Exactly as shown. Happy with it.","Soft and well made.","Packaging was neat and the product is solid."]
products = []
for k,(name,cat,price,sale,kind,color,variants,flags,stock,sold,desc) in enumerate(P, start=1):
    reviews = [{"id": f"rev-{k}-{j}", "author": random.choice(NAMES), "rating": random.choice([4,5,5]),
                "comment": random.choice(COMMENTS), "date": f"2026-11-{random.randint(1,28):02d}"} for j in range(random.randint(2,3))]
    products.append({
      "id": f"prod-{k:03d}", "slug": slug(name), "name": name, "categoryId": cat, "description": desc,
      "specifications": [{"label":"Material","value":"Premium blend"},{"label":"Care","value":"Machine wash cold"},{"label":"Origin","value":"Bangladesh"}],
      "price": price, **({"salePrice": sale} if sale else {}), "stock": stock,
      "images": [f"art:{kind}:{color}:{BGS[k%4]}", f"art:{kind}:{color}:{BGS[(k+1)%4]}"],
      "videos": [], "variants": variants,
      "isFeatured": "F" in flags, "isBestSeller": "B" in flags, "isNewArrival": "N" in flags, "isFreeDelivery": k in (1,2,5),
      "status": "active", "rating": round(sum(r["rating"] for r in reviews)/len(reviews),1),
      "reviews": reviews, "sold": sold, "createdAt": f"2026-{11 if 'N' in flags else 9}-{random.randint(2,26):02d}",
      "seo": {"title": f"{name} | Nunest Bucket", "description": desc}})
dump("products.json", products)

# ---------------------------------------------------------------- sliders, coupons, campaigns
dump("sliders.json", [
 {"id":"slide-001","title":"Hero: Everyday","heading":"Made for your everyday.","subtitle":"Cotton socks that stay soft, fit right and hold their shape wash after wash.","desktopImage":"art:sock:#171717:#EDE7DA","mobileImage":"art:sock:#171717:#EDE7DA","ctaText":"Shop socks","ctaUrl":"/category/socks","position":1,"startDate":"2026-11-01","endDate":"2027-12-31","active":True},
 {"id":"slide-002","title":"Hero: Watches","heading":"Time, kept simple.","subtitle":"Steel and leather watches with clean dials. Priced for daily wear.","desktopImage":"art:watch:#171717:#E9E2D4","mobileImage":"art:watch:#171717:#E9E2D4","ctaText":"See watches","ctaUrl":"/category/watches","position":2,"startDate":"2026-11-01","endDate":"2027-12-31","active":True},
 {"id":"slide-003","title":"Hero: Free delivery","heading":"Free delivery on selected socks.","subtitle":"Add a qualifying pair and we cover the delivery for your whole order.","desktopImage":"art:sock:#B99A72:#F1EBDF","mobileImage":"art:sock:#B99A72:#F1EBDF","ctaText":"Shop the offer","ctaUrl":"/shop?freeDelivery=1","position":3,"startDate":"2026-12-01","endDate":"2027-06-30","active":True},
])
dump("coupons.json", [
 {"id":"cpn-001","code":"WELCOME10","type":"percentage","value":10,"minimumOrder":500,"maximumDiscount":150,"usageLimit":500,"usedCount":12,"startDate":"2026-11-01","endDate":"2027-12-31","active":True},
 {"id":"cpn-002","code":"SAVE100","type":"fixed","value":100,"minimumOrder":1000,"maximumDiscount":0,"usageLimit":200,"usedCount":31,"startDate":"2026-11-01","endDate":"2027-12-31","active":True},
 {"id":"cpn-003","code":"SOCKS50","type":"fixed","value":50,"minimumOrder":300,"maximumDiscount":0,"usageLimit":100,"usedCount":4,"startDate":"2026-11-01","endDate":"2027-12-31","active":True,"restrictions":{"categoryIds":["cat-001"]}},
 {"id":"cpn-004","code":"OLD20","type":"percentage","value":20,"minimumOrder":0,"maximumDiscount":300,"usageLimit":50,"usedCount":50,"startDate":"2026-01-01","endDate":"2026-06-30","active":True},
])
dump("campaigns.json", [
 {"id":"campaign-001","title":"Free Delivery on Selected Socks","productIds":["prod-001","prod-002","prod-005"],"minimumOrderAmount":0,"startDate":"2026-12-01","endDate":"2027-06-30","active":True}])

# ---------------------------------------------------------------- customers, orders, shipments
ZONES = {"inside_dhaka": 70, "dhaka_suburban": 110, "outside_dhaka": 120}
SUBURBAN = {"dhaka/savar","dhaka/keraniganj","dhaka/dhamrai","gazipur/tongi","gazipur/gazipur-sadar","narayanganj/narayanganj-sadar"}
def zone_of(d,u):
    k=f"{d}/{u}"
    if d=="dhaka" and u in [slug(x) for x in DHAKA_CITY]: return "inside_dhaka"
    return "dhaka_suburban" if k in SUBURBAN else "outside_dhaka"

PLACES = [("Dhaka","Dhaka","Dhanmondi"),("Dhaka","Dhaka","Mirpur"),("Dhaka","Dhaka","Uttara"),("Dhaka","Dhaka","Savar"),
          ("Dhaka","Gazipur","Tongi"),("Chattogram","Chattogram","Panchlaish"),("Sylhet","Sylhet","Sylhet Sadar"),("Khulna","Khulna","Sonadanga")]
CUST = [("Demo Customer","01700000000"),("Nusrat Jahan","01711000001"),("Tanvir Ahmed","01811000002"),("Farhana Khan","01911000003"),("Imran Sarker","01611000004"),("Sadia Rahman","01511000005")]
customers = [{"id": f"cus-{i+1:03d}", "name": n, "phone": p, "addresses": [], "createdAt": "2026-11-0%d" % (i+1)} for i,(n,p) in enumerate(CUST)]
dump("customers.json", customers)

FLOW = ["order_placed","order_confirmed","processing","ready_for_shipment","shipped","out_for_delivery","delivered"]
orders, shipments = [], []
base = datetime(2026,12,6)
seq = {}
for n in range(16):
    day = base - timedelta(days=(15-n)*2 if n<15 else 0)
    ds = day.strftime("%Y%m%d"); seq[ds] = seq.get(ds,0)+1
    cust = customers[0] if n in (14,15) else random.choice(customers)
    div,dist,upa = random.choice(PLACES)
    items=[]
    for _ in range(random.randint(1,3)):
        p=random.choice(products)
        var={g["name"]: g["options"][0] for g in p["variants"]}
        items.append({"productId":p["id"],"name":p["name"],"image":p["images"][0],"quantity":random.randint(1,3),"unitPrice":p.get("salePrice",p["price"]),"selectedVariants":var})
    sub=sum(i["quantity"]*i["unitPrice"] for i in items)
    z=zone_of(slug(dist),slug(upa)); fee=ZONES[z]
    coupon = "WELCOME10" if sub>=500 and random.random()<.3 else None
    cd = min(round(sub*.1),150) if coupon else 0
    status = random.choices(FLOW+["cancelled"],weights=[2,2,2,1,1,1,7,1])[0] if n<14 else ["order_placed","shipped"][n-14]
    steps = FLOW[:FLOW.index(status)+1] if status in FLOW else FLOW[:random.randint(1,3)]+["cancelled"]
    hist=[{"status":s,"at":(day+timedelta(hours=2*i+1)).isoformat(),"actor":"customer" if i==0 else "admin"} for i,s in enumerate(steps)]
    num=f"NB-{ds}-{seq[ds]:04d}"
    orders.append({"id":f"ord-{n+1:04d}","orderNumber":num,"customer":{"fullName":cust["name"],"phone":cust["phone"]},
      "address":{"divisionId":slug(div),"divisionName":div,"districtId":slug(dist),"districtName":dist,"upazilaId":slug(upa),"upazilaName":upa,"area":"Demo Area","fullAddress":"House 12, Road 4"},
      "items":items,"subtotal":sub,"couponCode":coupon,"couponDiscount":cd,"deliveryFee":fee,"freeDeliveryDiscount":0,
      "total":sub-cd+fee,"paymentMethod":"cod","zone":z,"status":status,"statusHistory":hist,"notes":[],"createdAt":day.isoformat()})
    if status in ("shipped","out_for_delivery","delivered"):
        shipments.append({"id":f"ship-{len(shipments)+1:03d}","orderId":f"ord-{n+1:04d}","provider":random.choice(["steadfast","pathao","redx"]),
          "consignmentId":f"CN{random.randint(100000,999999)}","trackingStatus":"Delivered" if status=="delivered" else "In transit",
          "history":[{"status":"Parcel created","at":day.isoformat()},{"status":"In transit","at":(day+timedelta(days=1)).isoformat()}]})
dump("orders.json", orders)
dump("shipments.json", shipments)
print("Demo order for tracking:", orders[-2]["orderNumber"], orders[-2]["customer"]["phone"])
print("Orders:", len(orders), "Shipments:", len(shipments))
