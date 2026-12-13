// "Learn the terms" cards and the year timeline, BM and EN. Rates match lib/statutory.ts and lib/pcb.ts (2026).
import type { Lang } from "@/lib/i18n";

export type Term = {
  id: string;
  emoji: string;
  name: string;      // short name shown big
  full: string;      // full official name
  tagline: string;   // one sentence a newcomer understands
  staff?: string;    // staff share, e.g. "11%"
  company?: string;  // company share
  where?: string;    // portal / place it's paid or used
  more: string[];    // folded details
};
export type Milestone = { when: string; what: string };

const ms: { terms: Term[]; year: Milestone[] } = {
  terms: [
    { id: "epf", emoji: "🏦", name: "KWSP", full: "Kumpulan Wang Simpanan Pekerja (EPF)",
      tagline: "Simpanan persaraan staf. Wang ini milik staf, bukan cukai.",
      staff: "11%", company: "13%", where: "KWSP i-Akaun",
      more: [
        "Majikan bayar 12% jika gaji lebih RM5,000.",
        "Umur 60 ke atas (warganegara): staf 0%, majikan 4%. Pekerja asing: 2% + 2%.",
        "Borang bulanan dipanggil Borang A. Lewat bayar dikenakan caj.",
        "Staf boleh semak caruman dalam aplikasi KWSP mereka sendiri.",
      ] },
    { id: "socso", emoji: "🦺", name: "PERKESO", full: "Pertubuhan Keselamatan Sosial (SOCSO), Akta 4",
      tagline: "Perlindungan jika staf cedera semasa kerja atau dalam perjalanan ke kerja.",
      staff: "± 0.5%", company: "± 1.75%", where: "PERKESO ASSIST 2.0",
      more: [
        "Jumlah ikut jadual julat gaji, bukan peratus tepat. Gaji dikira sehingga RM6,000.",
        "Kategori 1 (bawah 60): staf dan majikan bayar. Kategori 2 (60 ke atas, pekerja asing): majikan sahaja.",
        "Juga membayar pencen hilang upaya, dan faedah kepada keluarga jika staf meninggal dunia.",
        "Kemalangan kerja: lapor kepada PERKESO segera (Borang 34).",
        "Aplikasi ini sediakan fail muat naik (SOCSO + SIP dalam satu fail).",
      ] },
    { id: "skbbk", emoji: "🌙", name: "SKBBK", full: "LINDUNG 24 Jam (Skim Bukan Bencana Kerja)",
      tagline: "Perlindungan kemalangan di luar waktu kerja: cuti, hujung minggu, malam.",
      staff: "± 0.75%", company: "0%", where: "Bersama PERKESO",
      more: [
        "Bermula 1 Jun 2026. Hanya staf yang bayar.",
        "Dibayar dalam fail PERKESO yang sama, tetapi ditunjukkan berasingan dalam slip gaji.",
      ] },
    { id: "eis", emoji: "🛟", name: "SIP", full: "Sistem Insurans Pekerjaan (EIS), Akta 800",
      tagline: "Jika staf diberhentikan, mereka dapat elaun bulanan sementara cari kerja baru.",
      staff: "0.2%", company: "0.2%", where: "Bersama PERKESO",
      more: [
        "Tidak termasuk staf yang berhenti sendiri.",
        "Hanya warganegara dan PR, umur 18 hingga 60. Pekerja asing tidak termasuk.",
        "Gaji dikira sehingga RM6,000. Juga membantu kos latihan semula.",
      ] },
    { id: "pcb", emoji: "🧾", name: "PCB", full: "Potongan Cukai Bulanan (MTD), LHDN",
      tagline: "Cukai pendapatan dipotong sikit setiap bulan, supaya tiada bil besar di hujung tahun.",
      staff: "Ikut formula", company: "0%", where: "LHDN e-PCB Plus",
      more: [
        "Dikira dengan formula rasmi LHDN: gaji, KWSP, kategori dan bilangan anak. Gaji rendah selalunya RM0.",
        "Kategori 1 = bujang. 2 = berkahwin, pasangan tidak bekerja. 3 = berkahwin, pasangan bekerja (atau bercerai/balu/duda).",
        "CP39 ialah nama data PCB bulanan yang dihantar kepada LHDN.",
        "Bukan cukai tambahan: PCB yang dipotong ditolak daripada cukai sebenar semasa e-Filing.",
      ] },
    { id: "ea", emoji: "📄", name: "Borang EA", full: "C.P.8A: penyata saraan tahunan",
      tagline: "Ringkasan gaji dan potongan setahun, untuk staf isi cukai.",
      where: "Diberi kepada staf",
      more: [
        "Majikan beri kepada setiap staf sebelum hujung Februari.",
        "Staf guna untuk isi Borang BE dalam e-Filing LHDN sebelum 30 April.",
        "Dalam aplikasi ini, staf buka dan cetak Borang EA sendiri selepas tahun tamat.",
      ] },
    { id: "e", emoji: "🏢", name: "Borang E + CP8D", full: "Laporan tahunan majikan kepada LHDN",
      tagline: "Syarikat lapor berapa ramai staf dan jumlah gaji yang dibayar setahun.",
      where: "LHDN e-Filing",
      more: [
        "Wajib walaupun tiada staf yang kena PCB.",
        "CP8D = senarai butiran setiap staf, dihantar bersama Borang E.",
        "Tarikh akhir 31 Mac. Aplikasi ini sediakan ringkasan dan CSV CP8D.",
      ] },
    { id: "other", emoji: "💡", name: "Istilah lain", full: "Yang mungkin anda dengar",
      tagline: "No. majikan, YTD, HRD Corp dan zakat.",
      more: [
        "No. majikan: nombor syarikat di KWSP, PERKESO dan LHDN (Nombor E). Isi dalam Maklumat Syarikat.",
        "YTD (setakat tahun ini): jumlah dari Januari hingga bulan semasa. Digunakan untuk kira PCB.",
        "HRD Corp: levi latihan, hanya jika ada 10+ staf warganegara. Tidak dikira oleh aplikasi; semak dengan akauntan.",
        "Zakat melalui potongan gaji mengurangkan PCB. Belum disokong dalam aplikasi ini.",
      ] },
  ],
  year: [
    { when: "Setiap bulan, sebelum 15hb", what: "Bayar KWSP, PERKESO + SIP dan PCB untuk gaji bulan lepas" },
    { when: "Hujung Februari", what: "Beri Borang EA kepada semua staf" },
    { when: "31 Mac", what: "Hantar Borang E + CP8D kepada LHDN" },
    { when: "30 April", what: "Staf isi e-Filing cukai (Borang BE)" },
  ],
};

const en: typeof ms = {
  terms: [
    { id: "epf", emoji: "🏦", name: "EPF", full: "Employees Provident Fund (KWSP)",
      tagline: "Retirement savings. The money belongs to the staff member; it isn't a tax.",
      staff: "11%", company: "13%", where: "KWSP i-Akaun",
      more: [
        "The company pays 12% if salary is over RM5,000.",
        "Age 60+ (citizens): staff 0%, company 4%. Foreign workers: 2% + 2%.",
        "The monthly form is called Borang A. Late payment is charged.",
        "Staff can check their contributions in their own KWSP app.",
      ] },
    { id: "socso", emoji: "🦺", name: "SOCSO", full: "Social Security Organisation (PERKESO), Act 4",
      tagline: "Cover if staff are hurt at work or on the way to work.",
      staff: "± 0.5%", company: "± 1.75%", where: "PERKESO ASSIST 2.0",
      more: [
        "Amounts come from a salary-band table, not an exact percentage. Salary counted up to RM6,000.",
        "Category 1 (under 60): staff and company pay. Category 2 (60+, foreign workers): company only.",
        "Also pays disability pensions, and benefits to the family if a staff member dies.",
        "Work accident: report to PERKESO straight away (Form 34).",
        "This app makes the upload file (SOCSO + EIS in one file).",
      ] },
    { id: "skbbk", emoji: "🌙", name: "SKBBK", full: "LINDUNG 24 Jam (Non-Employment Injury Scheme)",
      tagline: "Accident cover outside work hours: holidays, weekends, nights.",
      staff: "± 0.75%", company: "0%", where: "With PERKESO",
      more: [
        "Since 1 June 2026. Only staff pay it.",
        "Paid in the same PERKESO file, but shown on its own line on payslips.",
      ] },
    { id: "eis", emoji: "🛟", name: "EIS", full: "Employment Insurance System (SIP), Act 800",
      tagline: "If staff are let go, they get a monthly allowance while finding a new job.",
      staff: "0.2%", company: "0.2%", where: "With PERKESO",
      more: [
        "Doesn't cover staff who resign.",
        "Citizens and PR aged 18 to 60 only. Foreign workers aren't covered.",
        "Salary counted up to RM6,000. Also helps with retraining costs.",
      ] },
    { id: "pcb", emoji: "🧾", name: "PCB", full: "Monthly Tax Deduction (MTD), LHDN",
      tagline: "Income tax taken a little each month, so there's no big bill at year end.",
      staff: "By formula", company: "0%", where: "LHDN e-PCB Plus",
      more: [
        "Worked out with LHDN's official formula: salary, EPF, category and children. Lower salaries are often RM0.",
        "Category 1 = single. 2 = married, spouse not working. 3 = married, spouse working (or divorced/widowed).",
        "CP39 is the name of the monthly PCB data sent to LHDN.",
        "Not an extra tax: PCB already paid comes off the real tax during e-Filing.",
      ] },
    { id: "ea", emoji: "📄", name: "Borang EA", full: "C.P.8A: yearly pay statement",
      tagline: "The year's pay and deductions in one page, so staff can file their tax.",
      where: "Given to staff",
      more: [
        "The company gives one to every staff member by the end of February.",
        "Staff use it to fill in Borang BE in LHDN e-Filing by 30 April.",
        "In this app staff open and print their own Borang EA once the year ends.",
      ] },
    { id: "e", emoji: "🏢", name: "Borang E + CP8D", full: "The employer's yearly report to LHDN",
      tagline: "The company reports how many staff it had and how much it paid them.",
      where: "LHDN e-Filing",
      more: [
        "Required even if no one paid PCB.",
        "CP8D = the per-staff detail list, sent with Borang E.",
        "Deadline 31 March. This app makes the summary and the CP8D CSV.",
      ] },
    { id: "other", emoji: "💡", name: "Other terms", full: "Words you may hear",
      tagline: "Employer no., YTD, HRD Corp and zakat.",
      more: [
        "Employer no.: the company's number at KWSP, PERKESO and LHDN (E number). Fill in under Company details.",
        "YTD (year to date): totals from January to now. Used to work out PCB.",
        "HRD Corp: a training levy, only with 10+ citizen staff. Not calculated by the app; check with your accountant.",
        "Zakat paid through salary lowers PCB. Not supported in this app yet.",
      ] },
  ],
  year: [
    { when: "Every month, by the 15th", what: "Pay EPF, SOCSO + EIS and PCB for last month's salary" },
    { when: "End of February", what: "Give Borang EA to all staff" },
    { when: "31 March", what: "Submit Borang E + CP8D to LHDN" },
    { when: "30 April", what: "Staff file their tax (Borang BE)" },
  ],
};

export const learn = (lang: Lang) => (lang === "en" ? en : ms);
