// Turns the free-text GitHub location into a point on the globe. Small on purpose:
// if we don't recognise a place we say nothing, we never guess.
export type Point = [lat: number, lon: number];

const PLACES: Record<string, Point> = {
  // cities
  "seoul|서울": [37.6, 127], "seongnam|pangyo|gyeonggi|gyeonggi-do|suwon": [37.4, 127.1], "busan|부산": [35.2, 129.1], "daejeon|대전": [36.4, 127.4], "jeju": [33.4, 126.5],
  "tokyo|東京|yokohama|kanagawa": [35.7, 139.7], "osaka|kyoto|kobe": [34.7, 135.5], "matsue": [35.5, 133.1], "gifu|nagoya": [35.3, 136.9], "fukuoka": [33.6, 130.4], "sapporo": [43.1, 141.4],
  "beijing|北京": [39.9, 116.4], "shanghai|上海": [31.2, 121.5], "hangzhou|杭州": [30.3, 120.2], "shenzhen|guangzhou|深圳|广州": [22.6, 114], "chengdu|成都": [30.6, 104.1], "hong kong": [22.3, 114.2], "taipei|taiwan|台北": [25, 121.5],
  "singapore": [1.35, 103.8], "kuala lumpur|malaysia": [3.1, 101.7], "jakarta|indonesia|bandung": [-6.2, 106.8], "bangkok|thailand|chiang mai": [13.8, 100.5], "hanoi": [21, 105.8], "ho chi minh|saigon|vietnam": [10.8, 106.7], "manila|philippines": [14.6, 121],
  "bangalore|bengaluru": [13, 77.6], "mumbai|pune": [19.1, 72.9], "delhi|new delhi|gurgaon|noida": [28.6, 77.2], "hyderabad": [17.4, 78.5], "chennai": [13.1, 80.3], "kolkata": [22.6, 88.4], "dhaka|bangladesh": [23.8, 90.4], "karachi|pakistan": [24.9, 67], "lahore|islamabad": [31.5, 74.3], "kathmandu|nepal": [27.7, 85.3], "colombo|sri lanka": [6.9, 79.9],
  "dubai|uae|united arab emirates|abu dhabi": [25.2, 55.3], "tel aviv|israel": [32.1, 34.8], "istanbul": [41, 29], "ankara|turkey|türkiye": [39.9, 32.9], "tehran|iran": [35.7, 51.4], "riyadh|saudi arabia": [24.7, 46.7],
  "london": [51.5, -0.1], "bath|bristol": [51.4, -2.4], "manchester|leeds": [53.5, -2.2], "edinburgh|glasgow|scotland": [55.9, -3.2], "cambridge, uk|oxford": [52, -0.6], "dublin|ireland": [53.3, -6.3],
  "paris": [48.9, 2.35], "lyon": [45.8, 4.8], "toulouse|bordeaux": [43.6, 1.4], "berlin": [52.5, 13.4], "munich|münchen": [48.1, 11.6], "hamburg": [53.6, 10], "stuttgart": [48.8, 9.2], "cologne|köln|düsseldorf": [50.9, 7], "frankfurt": [50.1, 8.7],
  "amsterdam|utrecht|rotterdam": [52.4, 4.9], "ghent|antwerp|brussels|belgium": [51, 4.2], "zurich|zürich|switzerland|bern|geneva|lausanne": [47.4, 8.5], "vienna|wien": [48.2, 16.4], "prague|czech republic|czechia|brno": [50.1, 14.4],
  "warsaw|poland": [52.2, 21], "kraków|krakow|wroclaw|wrocław": [50.1, 19.9], "budapest|hungary": [47.5, 19], "bucharest|romania|cluj": [44.4, 26.1], "sofia|bulgaria": [42.7, 23.3], "thessaloniki": [40.6, 22.9], "athens|greece": [38, 23.7], "belgrade|serbia": [44.8, 20.5], "zagreb|croatia": [45.8, 16],
  "copenhagen|denmark|aarhus": [55.7, 12.6], "oslo|norway": [59.9, 10.8], "stockholm|sweden|gothenburg|malmö": [59.3, 18.1], "helsinki|finland": [60.2, 24.9], "tallinn|estonia": [59.4, 24.8], "vilnius|lithuania": [54.7, 25.3], "riga|latvia": [56.9, 24.1], "reykjavik|iceland": [64.1, -21.9],
  "kyiv|kiev|ukraine|lviv": [50.5, 30.5], "moscow|russia|saint petersburg|st. petersburg": [55.8, 37.6], "minsk|belarus": [53.9, 27.6],
  "madrid": [40.4, -3.7], "barcelona|valencia": [41.4, 2.2], "lisbon|lisboa": [38.7, -9.1], "porto": [41.1, -8.6], "rome|roma": [41.9, 12.5], "milan|milano|turin": [45.5, 9.2], "catania|sicily": [37.5, 15.1],
  "lagos|nigeria": [6.5, 3.4], "nairobi|kenya": [-1.3, 36.8], "cairo|egypt": [30, 31.2], "cape town": [-33.9, 18.4], "johannesburg|south africa": [-26.2, 28], "accra|ghana": [5.6, -0.2], "casablanca|morocco": [33.6, -7.6], "tunis|tunisia": [36.8, 10.2],
  "são paulo|sao paulo": [-23.5, -46.6], "rio de janeiro": [-22.9, -43.2], "buenos aires": [-34.6, -58.4], "córdoba, argentina|cordoba, argentina": [-31.4, -64.2], "santiago|chile": [-33.4, -70.7], "montevideo|uruguay": [-34.9, -56.2], "lima|peru": [-12, -77], "bogotá|bogota|medellin|medellín": [4.7, -74.1], "mexico city|cdmx|guadalajara": [19.4, -99.1],
  "toronto|waterloo, ontario|hamilton, ontario|ontario": [43.7, -79.4], "vancouver|british columbia": [49.3, -123.1], "montreal|montréal|quebec": [45.5, -73.6], "ottawa": [45.4, -75.7], "calgary|edmonton|alberta": [51, -114],
  "sydney": [-33.9, 151.2], "melbourne": [-37.8, 145], "brisbane": [-27.5, 153], "perth": [-31.9, 115.9], "adelaide": [-34.9, 138.6], "auckland|wellington|new zealand": [-36.8, 174.8],
  "san francisco|sf|bay area|oakland|berkeley|palo alto|stanford|mountain view|sunnyvale|san jose|redwood city|menlo park|cupertino|half moon bay|silicon valley": [37.7, -122.4],
  "los angeles|santa monica|pasadena": [34.1, -118.2], "san diego|carlsbad": [32.7, -117.2], "seattle|redmond|bellevue": [47.6, -122.3], "portland": [45.5, -122.7], "salt lake city": [40.8, -111.9], "denver|boulder|colorado": [39.7, -105], "phoenix|arizona": [33.4, -112.1], "las vegas": [36.2, -115.1],
  "austin": [30.3, -97.7], "dallas|houston|texas|tx": [31, -97], "chicago|illinois|il": [41.9, -87.6], "minneapolis|minnesota": [45, -93.3], "des moines|iowa": [41.6, -93.6], "detroit|ann arbor|michigan": [42.3, -83], "nashville|tennessee|tn": [36.2, -86.8], "atlanta": [33.7, -84.4], "little rock|arkansas": [34.7, -92.3], "st. louis|missouri": [38.6, -90.2], "new orleans|louisiana": [30, -90.1],
  "new york|nyc|brooklyn|manhattan|new jersey|hudson valley": [40.7, -74], "buffalo": [42.9, -78.9], "boston|cambridge, ma|massachusetts|marlborough|ma": [42.4, -71.1], "philadelphia": [40, -75.2], "pittsburgh": [40.4, -80], "washington, dc|washington dc|washington, d.c": [38.9, -77], "richmond|virginia|va": [37.5, -77.4], "charlotte|raleigh|durham|apex, nc|north carolina|nc": [35.8, -78.6], "miami|florida|orlando|fl": [25.8, -80.2], "columbus|cleveland|cincinnati|ohio": [40, -83], "honolulu|hawaii": [21.3, -157.9],
  // regions and countries, only used when no city matched
  "california": [36.8, -119.8], "utah": [40.8, -111.9], "oregon": [45.5, -122.7], "south korea|korea|republic of korea|대한민국|한국": [37.6, 127], "japan|日本": [35.7, 139.7], "china|中国": [31.2, 121.5], "india": [20.6, 78.9],
  "united kingdom|uk|england": [51.5, -0.1], "france": [48.9, 2.35], "germany|deutschland": [51.2, 10.4], "netherlands|the netherlands": [52.4, 4.9], "austria": [48.2, 16.4], "spain|españa": [40.4, -3.7], "portugal": [38.7, -9.1], "italy|italia": [41.9, 12.5],
  "brazil|brasil": [-15.8, -47.9], "argentina": [-34.6, -58.4], "colombia": [4.7, -74.1], "mexico|méxico": [19.4, -99.1], "canada": [45.4, -75.7], "australia": [-33.9, 151.2],
};
// "Paris, France" must find Paris, so the table is searched in order: cities first, then regions.
const TABLE = Object.entries(PLACES).map(([names, point]) => ({
  re: new RegExp(`(?<![\\p{L}])(?:${names.replace(/\./g, "\\.")})(?![\\p{L}])`, "iu"),
  point,
}));

export function locate(location: string | null | undefined): Point | null {
  if (!location) return null;
  return TABLE.find((t) => t.re.test(location))?.point ?? null;
}

export function kmApart([la1, lo1]: Point, [la2, lo2]: Point): number {
  const r = Math.PI / 180;
  const a = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
}
