"use client";

import { useState } from "react";
import Link from "next/link";

const categories = ["הכל", "ארוחות בוקר", "פיקניק", "מחבת וסיר אחד", "ללא תוספת סוכר"] as const;
type Category = (typeof categories)[number];
type Recipe = { id: string; title: string; description: string; tags: Category[]; time: string; yield: string; gear: string; ingredients: string[]; steps: string[]; tip: string; color: string };

const recipes: Recipe[] = [
  { id: "banana-pancakes", title: "פנקייק בננה לדרך", description: "בוקר משפחתי שאפשר להכין גם ערב קודם.", tags: ["ארוחות בוקר", "ללא תוספת סוכר"], time: "20 דקות", yield: "כ-10 קטנים", gear: "מחבת, קערה ומזלג", ingredients: ["בננה בשלה", "ביצה", "כוס קמח", "¾ כוס חלב", "כפית אבקת אפייה", "מעט שמן למחבת"], steps: ["מועכים את הבננה ומערבבים עם הביצה והחלב.", "מוסיפים קמח ואבקת אפייה בהדרגה עד לקבלת בלילה סמיכה אך נוחה למזיגה.", "מטגנים מנות קטנות באש בינונית-נמוכה עד להתייצבות משני הצדדים."], tip: "לארוחה מגוונת אפשר להגיש עם יוגורט ופרי. אם מכינים מראש, מקררים ושומרים בקירור.", color: "bg-[#f4e7cc]" },
  { id: "almond-pancakes", title: "פנקייק שקדים ויוגורט", description: "פנקייק עדין בלי קמח דגנים; מתאים גם לארוחת בוקר משותפת.", tags: ["ארוחות בוקר", "ללא תוספת סוכר"], time: "15 דקות", yield: "4–6 קטנים", gear: "קערה ומחבת", ingredients: ["2 ביצים", "3 כפות קמח שקדים", "2 כפות יוגורט טבעי", "½ כפית אבקת אפייה", "מעט קינמון", "מעט שמן"], steps: ["טורפים את כל החומרים עד לבלילה אחידה.", "מחממים מעט שמן במחבת על אש נמוכה.", "יוצקים פנקייקים קטנים והופכים בזהירות כשהשוליים מתייצבים; מבשלים עד שהמרכז עשוי."], tip: "קמח שקדים משחים מהר. מומלץ להכין פנקייקים קטנים ולהגיש עם פירות ויוגורט.", color: "bg-[#ece5d7]" },
  { id: "cottage-wrap", title: "טורטיית קוטג׳ וביצים", description: "בסיס רך למילוי טונה, ירקות או אבוקדו, שמכינים בבית.", tags: ["פיקניק", "ללא תוספת סוכר"], time: "35–45 דקות", yield: "טורטייה גדולה", gear: "בלנדר, תנור ונייר אפייה", ingredients: ["150 גרם קוטג׳", "2 ביצים", "מלח ותבלינים לפי הטעם"], steps: ["טוחנים את הקוטג׳ והביצים לבלילה חלקה.", "משטחים על נייר אפייה משומן קלות בשכבה אחידה.", "אופים ב-180 מעלות כ-25–35 דקות, עד שהיא יציבה וזהובה. מצננים וממלאים."], tip: "מכינים בבית, שומרים בקירור ולוקחים בצידנית. מוסיפים ירקות ומילוי לפי הטעם.", color: "bg-[#dce8d6]" },
  { id: "tahini-flatbread", title: "לחם מחבת מטחינה", description: "לחם קטן ורך משלושה מרכיבים עיקריים, בלי תנור.", tags: ["ארוחות בוקר", "מחבת וסיר אחד", "ללא תוספת סוכר"], time: "10 דקות", yield: "לחם קטן אחד", gear: "מחבת ומכסה", ingredients: ["ביצה", "2 כפות טחינה גולמית", "¼ כפית אבקת אפייה", "קורט מלח", "מעט שמן למחבת"], steps: ["מערבבים ביצה, טחינה, אבקת אפייה ומלח.", "יוצקים למחבת משומנת קלות על אש נמוכה ומכסים.", "כשהבסיס יציב, הופכים וממשיכים לבשל עד שהמרכז מוכן."], tip: "טעים עם קוטג׳, אבוקדו או חביתה, לצד ירקות.", color: "bg-[#f0dfc5]" },
  { id: "tuna-picnic", title: "פיקניק טונה וביצים", description: "מגש הרכבה שכל ילד יכול לבחור ממנו את הכריך שלו.", tags: ["פיקניק"], time: "15 דקות", yield: "3–4 סועדים", gear: "צידנית, סכין וקופסאות", ingredients: ["3 ביצים קשות", "2 קופסאות טונה", "פיתות או לחם", "מלפפונים וגמבה", "אבוקדו", "טחינה או שמן זית"], steps: ["מכינים את הביצים בבית ומצננים במקרר.", "שוטפים וחותכים את הירקות, ואורזים כל מרכיב בקופסה נפרדת בקירור.", "פותחים את הטונה ומרכיבים כריכים או צלחות בזמן הפיקניק."], tip: "שומרים את הביצים, הירקות החתוכים והממרחים בקירור עד הארוחה.", color: "bg-[#dfe8d5]" },
  { id: "red-pasta", title: "פסטה אדומה בסיר אחד", description: "ארוחת ערב חמה, קלה וחסכונית אחרי יום של הליכה.", tags: ["מחבת וסיר אחד"], time: "25 דקות", yield: "3–4 סועדים", gear: "סיר עם מכסה וכף", ingredients: ["300 גרם פסטה", "400 גרם עגבניות מרוסקות", "2 כפות רסק עגבניות", "בצל קטן", "שן שום", "שמן זית", "מים ומלח לפי הצורך"], steps: ["מטגנים בצל ושום במעט שמן, מוסיפים עגבניות ורסק.", "מוסיפים את הפסטה ומים עד שהיא מכוסה כמעט לגמרי.", "מבשלים לפי הוראות האריזה ומערבבים מדי פעם; מוסיפים מים במידת הצורך עד שהפסטה רכה והרוטב סמיך."], tip: "אפשר להוסיף שעועית מבושלת או גבינה ולהגיש לצד ירקות לארוחה מגוונת.", color: "bg-[#eedbd4]" },
];

const equipment = ["גזייה ובלון גז תואם", "סיר, מחבת ומכסה", "כף ערבוב וסכין", "קרש חיתוך", "צלחות, כוסות וסכו״ם רב-פעמיים", "צידנית וקרחומים", "מים לשתייה ולניקוי", "קופסאות אחסון", "סבון ידיים ונייר סופג", "שקיות לאיסוף אשפה"];
const tips = [
  { title: "תכננו לפני שקונים", text: "בחרו מראש ארוחה עיקרית אחת לכל יום. בדקו מה כבר יש בבית וקנו מרכיבים שאפשר לשלב בכמה ארוחות." },
  { title: "את הבוקר מכינים בבית", text: "ערבבו מצרכים יבשים לפנקייקים מראש וארזו קופסאות מסומנות, כדי שלא תצטרכו לסחוב את כל המזווה." },
  { title: "אוכל וציוד בנפרד", text: "הכינו קופסת בישול קבועה עם כלי העבודה והתבלינים. דאגו לקירור של מזון מתכלה ולהפרדה מבשר נא." },
];

export default function CookingGuide() {
  const [category, setCategory] = useState<Category>("הכל");
  const [checked, setChecked] = useState<string[]>([]);
  const [copyStatus, setCopyStatus] = useState("");
  const visible = recipes.filter((recipe) => category === "הכל" || recipe.tags.includes(category));

  async function copyIngredients(recipe: Recipe) {
    const text = recipe.title + "\n" + recipe.ingredients.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("המרכיבים הועתקו: " + recipe.title);
    } catch {
      setCopyStatus("לא ניתן להעתיק אוטומטית. אפשר לסמן ולהעתיק את המרכיבים.");
    }
  }

  return (
    <>
      <section id="recipes" className="scroll-mt-28 pt-12" aria-labelledby="recipes-title">
        <div className="mb-6">
          <h2 id="recipes-title" className="text-3xl font-bold text-stone-900 dark:text-stone-100">מתכונים לדרך</h2>
          <p className="mt-2 text-stone-600 dark:text-stone-300">לפי מה שמתחשק לבשל ומתי אתם יוצאים.</p>
        </div>
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="סינון מתכונים">
          {categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => { setCategory(item); setCopyStatus(""); }} className={`min-h-11 rounded-full border px-4 py-2 font-medium transition ${category === item ? "border-[#1f3b2d] bg-[#1f3b2d] text-white" : "border-stone-300 bg-white text-stone-700 hover:border-emerald-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"}`}>{item}</button>)}
        </div>
        <p aria-live="polite" className="mb-3 text-sm text-stone-600 dark:text-stone-300">{visible.length} מתכונים</p>
        <p role="status" className="mb-3 text-sm text-emerald-800 dark:text-emerald-300">{copyStatus}</p>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((recipe) => (
            <article key={recipe.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-900">
              <div className={`min-h-40 p-5 text-[#1f3b2d] ${recipe.color}`}>
                <p className="mb-3 text-sm font-medium">{recipe.tags[0]} · {recipe.time}</p>
                <h3 className="text-2xl font-bold leading-tight">{recipe.title}</h3>
                <p className="mt-2 leading-relaxed">{recipe.description}</p>
              </div>
              <div className="p-5">
                <p className="mb-3 text-sm text-stone-600 dark:text-stone-300">{recipe.yield} · {recipe.gear}</p>
                <details className="group">
                  <summary className="min-h-11 cursor-pointer rounded-xl border border-stone-300 px-3 py-3 font-semibold text-[#1f3b2d] hover:bg-stone-50 dark:border-stone-600 dark:text-emerald-300 dark:hover:bg-stone-800">למתכון המלא</summary>
                  <div className="mt-4 space-y-4 text-base leading-relaxed text-stone-800 dark:text-stone-200">
                    <div><h4 className="font-bold">מצרכים</h4><ul className="mt-2 list-disc space-y-1 ps-5">{recipe.ingredients.map((ingredient) => <li key={ingredient}>{ingredient}</li>)}</ul></div>
                    <div><h4 className="font-bold">אופן ההכנה</h4><ol className="mt-2 list-decimal space-y-2 ps-5">{recipe.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
                    <p className="rounded-xl bg-stone-100 p-3 dark:bg-stone-800"><strong>טיפ לדרך:</strong> {recipe.tip}</p>
                    <button type="button" onClick={() => copyIngredients(recipe)} className="w-full rounded-xl bg-[#1f3b2d] px-3 py-3 font-semibold text-white hover:bg-[#315240]">העתקת המצרכים</button>
                  </div>
                </details>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-12" aria-labelledby="tips-title">
        <h2 id="tips-title" className="mb-5 text-3xl font-bold text-stone-900 dark:text-stone-100">טיפים שעושים את ההבדל</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {tips.map((tip) => <article key={tip.title} className="rounded-2xl border border-stone-200 bg-white/80 p-5 dark:border-stone-700 dark:bg-stone-900"><h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">{tip.title}</h3><p className="mt-2 leading-relaxed text-stone-600 dark:text-stone-300">{tip.text}</p></article>)}
        </div>
        <p className="mt-4 text-sm text-stone-600 dark:text-stone-300">שמרו אוכל מתכלה בצידנית עם קרחומים, הפרידו מזון נא מאוכל מוכן ושטפו ידיים. <a href="https://ask.fsis.usda.gov/article/How-can-I-keep-food-safe-while-engaging-in-outdoor-activites" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">הנחיות בטיחות מזון של USDA</a>.</p>
      </section>
      <section id="equipment" className="mt-12 scroll-mt-28 rounded-3xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900 sm:p-8" aria-labelledby="equipment-title">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="equipment-title" className="text-2xl font-bold text-stone-900 dark:text-stone-100">רשימת ציוד לבישול בשטח</h2><span aria-live="polite" className="font-semibold text-stone-600 dark:text-stone-300">{checked.length} מתוך {equipment.length}</span></div>
        <p className="mt-2 text-stone-600 dark:text-stone-300">סמנו מה כבר ארזתם לפני היציאה.</p>
        <progress className="my-5 h-2 w-full accent-[#1f3b2d]" value={checked.length} max={equipment.length} aria-label="ציוד שנארז" />
        <div className="grid gap-2 sm:grid-cols-2">
          {equipment.map((item) => <label key={item} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700 ${checked.includes(item) ? "bg-emerald-50 text-emerald-950 line-through dark:bg-emerald-950 dark:text-emerald-100" : "text-stone-800 dark:text-stone-100"}`}><input type="checkbox" className="size-5 accent-[#1f3b2d]" checked={checked.includes(item)} onChange={(event) => setChecked((prev) => event.target.checked ? [...prev, item] : prev.filter((value) => value !== item))} />{item}</label>)}
        </div>
        <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setChecked([])} className="min-h-11 rounded-xl border border-stone-300 px-4 font-medium text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800">איפוס רשימה</button><Link href="/gear" className="inline-flex min-h-11 items-center rounded-xl bg-[#1f3b2d] px-4 font-semibold text-white">למרכז הציוד</Link></div>
      </section>
    </>
  );
}
