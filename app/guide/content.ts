// Guide text, BM and EN. Long prose lives here instead of lib/i18n.ts to keep the UI dictionary short.
// Keep both languages in step: same topics, same order.
import type { Lang } from "@/lib/i18n";

export type Topic = { title: string; steps: string[] };
type Guide = { staff: Topic[]; admin: Topic[] };

const ms: Guide = {
  staff: [
    { title: "Tuntut resit", steps: [
      "Tekan Tuntutan → Tuntutan baru. Ambil gambar resit (atau pilih fail PDF), isi jumlah dan kategori.",
      "Status: Menunggu → Diluluskan atau Ditolak → Dibayar. Tuntutan yang diluluskan dibayar bersama gaji bulan berikutnya.",
      "Jika ditolak, sebabnya ditunjukkan pada tuntutan itu. Buat tuntutan baru jika perlu.",
    ] },
    { title: "Cuti dan MC", steps: [
      "Tekan Cuti → Mohon cuti. Pilih jenis, tarikh, dan separuh hari jika perlu.",
      "Untuk MC, lampirkan gambar surat MC. Admin boleh melihatnya; staf lain tidak.",
      "Baki cuti ditunjukkan di atas senarai. Hari Jumaat (hari rehat) dan cuti umum tidak ditolak.",
    ] },
    { title: "Slip gaji", steps: [
      "Tekan Gaji untuk melihat slip setiap bulan selepas admin memuktamadkan gaji.",
      "Slip menunjukkan gaji kasar, potongan KWSP, PERKESO, SIP, PCB, dan jumlah setakat tahun ini.",
      "Tekan Cetak untuk simpan sebagai PDF.",
    ] },
    { title: "Borang EA", steps: [
      "Borang EA tahun lepas muncul di halaman Gaji selepas tahun itu tamat (biasanya sebelum akhir Februari).",
      "Gunakannya untuk mengisi e-Filing LHDN (BE). Semak jumlah dengan slip gaji anda.",
    ] },
    { title: "Profil dan gambar", steps: [
      "Tekan gambar bulat di atas untuk buka Profil Saya dan tukar gambar profil.",
      "Butiran lain (IC, bank, gaji) dikemas kini oleh admin. Maklumkan admin jika ada perubahan.",
    ] },
  ],
  admin: [
    { title: "Kitaran gaji bulanan", steps: [
      "Awal bulan: import kehadiran bulan lepas (Kehadiran → Import CSV) dan semak hari yang lewat atau tidak hadir.",
      "Gaji → bulan → Mula. Hari bekerja, tidak hadir dan lewat diisi dari kehadiran. Tuntutan yang diluluskan dan pendahuluan dimasukkan.",
      "Semak setiap slip. Ubah jika perlu, kemudian Kira semula. Draf boleh dimulakan semula.",
      "Muktamadkan: slip dikunci, tuntutan ditanda dibayar, dan staf boleh melihat slip mereka.",
      "Bayar gaji bersih menggunakan senarai bank di halaman yang sama.",
    ] },
    { title: "Caruman berkanun (sebelum 15hb)", steps: [
      "KWSP, PERKESO (SOCSO + SKBBK), SIP dan PCB untuk sesuatu bulan perlu dibayar sebelum 15hb bulan berikutnya.",
      "PERKESO: di halaman gaji yang dimuktamadkan, tekan Muat turun fail PERKESO. Di ASSIST 2.0 pilih Caruman → SOCSO + EIS → Text File dan muat naik fail itu.",
      "Fail perlukan No. majikan PERKESO (Maklumat Syarikat) dan No. IC setiap staf (No. PERKESO untuk pekerja asing).",
      "KWSP (i-Akaun) dan PCB (e-PCB Plus): fail belum disokong. Masukkan jumlah dari Ringkasan berkanun secara manual sehingga spesifikasi rasmi diperoleh.",
      "Tandakan setiap tugasan selesai pada banner peringatan di halaman Urus.",
    ] },
    { title: "Kehadiran", steps: [
      "Format CSV: nama pengguna, tarikh, masa masuk, masa keluar. Tarikh YYYY-MM-DD atau DD/MM/YYYY.",
      "Waktu kerja: Ahad–Khamis 9:00–18:00, Sabtu 8:30–14:00, Jumaat rehat. Lewat dikira selepas tempoh ihsan.",
      "Hari yang dibetulkan secara manual tidak ditimpa oleh import seterusnya.",
    ] },
    { title: "Skylift", steps: [
      "Tandakan Operator skylift dalam profil staf. Operator dapat tab Skylift: tekan Mula di tapak dan Tamat bila siap.",
      "Lupa tekan? Operator atau admin boleh tambah masa kemudian. Ia ditanda Diisi kemudian.",
      "Masa skylift digabung dengan masa cap jari untuk cadangan OT di halaman Kehadiran, tanpa dikira dua kali. Sahkan OT seperti biasa.",
      "Kehadiran → Semak padanan: cap jari di sebelah masa skylift, dengan tanda bila tak sama. Lulus, Ubah atau Tolak OT setiap hari sebelum Mula Gaji.",
    ] },
    { title: "Akhir tahun (EA, E, CP8D)", steps: [
      "Hujung Tahun → pilih tahun. Untuk bulan yang tidak dibayar melalui aplikasi, isi Jumlah luar aplikasi bagi setiap staf.",
      "Borang EA: beri kepada staf sebelum 28 Februari. Staf melihatnya sendiri selepas tahun tamat.",
      "Borang E + CP8D: muat turun CSV CP8D dan hantar Borang E melalui e-Filing sebelum 31 Mac.",
    ] },
    { title: "Staf baru atau berhenti", steps: [
      "Staf → Tambah. Isi IC, tarikh mula, kategori PCB, bilangan anak, bank, dan jenis gaji.",
      "Untuk staf yang berhenti, nyahaktifkan akaun. Slip lama kekal.",
    ] },
  ],
};

const en: Guide = {
  staff: [
    { title: "Claim a receipt", steps: [
      "Tap Claims → New claim. Take a photo of the receipt (or pick a PDF), then fill in the amount and category.",
      "Status: Pending → Approved or Rejected → Paid. Approved claims are paid with the next month's salary.",
      "If rejected, the reason is shown on the claim. Make a new claim if needed.",
    ] },
    { title: "Leave and MC", steps: [
      "Tap Leave → Apply. Choose the type, dates, and half day if needed.",
      "For MC, attach a photo of the MC slip. Admin can see it; other staff cannot.",
      "Your balance is shown above the list. Fridays (rest day) and public holidays aren't deducted.",
    ] },
    { title: "Payslips", steps: [
      "Tap Pay to see each month's payslip once admin finalises the payroll.",
      "It shows gross pay, EPF, SOCSO, EIS and PCB deductions, and year-to-date totals.",
      "Tap Print to save it as a PDF.",
    ] },
    { title: "Borang EA", steps: [
      "Last year's Borang EA appears on the Pay page once the year has ended (usually before the end of February).",
      "Use it for your LHDN e-Filing (BE). Check the totals against your payslips.",
    ] },
    { title: "Profile and photo", steps: [
      "Tap the round picture at the top to open My Profile and change your photo.",
      "Other details (IC, bank, salary) are updated by admin. Tell admin if anything changes.",
    ] },
  ],
  admin: [
    { title: "Monthly payroll cycle", steps: [
      "Start of month: import last month's attendance (Attendance → Import CSV) and check late or absent days.",
      "Payroll → month → Start. Worked, absent and late figures come from attendance. Approved claims and advances are included.",
      "Check every payslip. Edit if needed, then Recalculate. A draft can be restarted.",
      "Finalise: payslips lock, claims are marked paid, and staff can see their payslips.",
      "Pay net salaries using the bank list on the same page.",
    ] },
    { title: "Statutory payments (by the 15th)", steps: [
      "EPF, SOCSO (+ SKBBK), EIS and PCB for a month are due by the 15th of the following month.",
      "PERKESO: on a finalised payroll page, tap Download PERKESO file. In ASSIST 2.0 choose Contribution → SOCSO + EIS → Text File and upload it.",
      "The file needs the employer PERKESO no. (Company details) and every staff member's IC no. (PERKESO no. for foreign workers).",
      "EPF (i-Akaun) and PCB (e-PCB Plus): files aren't supported yet. Key in the amounts from the Statutory summary until the official specs are in hand.",
      "Mark each task done on the reminder banner on the Manage page.",
    ] },
    { title: "Attendance", steps: [
      "CSV format: username, date, time in, time out. Dates as YYYY-MM-DD or DD/MM/YYYY.",
      "Work hours: Sun–Thu 9:00–18:00, Sat 8:30–14:00, Friday rest. Lateness counts after the grace period.",
      "Days you fix by hand aren't overwritten by later imports.",
    ] },
    { title: "Skylift", steps: [
      "Tick Skylift operator on the staff profile. Operators get a Skylift tab: tap Start at the site and Finish when done.",
      "Forgot to tap? The operator or the admin can add the times later. They are marked Entered later.",
      "Skylift times are merged with fingerprint times for the OT suggestion on the Attendance page, never counted twice. Confirm OT as usual.",
      "Attendance → Check matches: fingerprint beside skylift times, flagged where they differ. Approve, change or reject each day's OT before starting payroll.",
    ] },
    { title: "Year end (EA, E, CP8D)", steps: [
      "Year End → pick the year. For months not paid through the app, fill in Totals for months outside the app for each staff member.",
      "Borang EA: give to staff by 28 February. Staff see their own once the year ends.",
      "Borang E + CP8D: download the CP8D CSV and submit Borang E through e-Filing by 31 March.",
    ] },
    { title: "New or leaving staff", steps: [
      "Staff → Add. Fill in IC, start date, PCB category, children, bank and pay type.",
      "For staff who leave, deactivate the account. Old payslips stay.",
    ] },
  ],
};

export const guide = (lang: Lang): Guide => (lang === "en" ? en : ms);
