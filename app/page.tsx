'use client'
import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { CalendarDays, Clock3, LogIn, X } from 'lucide-react'

export default function TakvimSayfasi() {
  const [secilenTarih, setSecilenTarih] = useState<string | null>(null);
  const [planlar, setPlanlar] = useState<any[]>([]);
  const [duzenlenenPlan, setDuzenlenenPlan] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const planlariGetir = useCallback(async () => {
    const { data, error } = await supabase.from('planlar').select('*');
    if (error) return;

    const formatli = data.map(p => ({
      id: String(p.id),
      title: p.kategori === 'Maç' ? `⚽ ${p.baslik}` : p.baslik,
      start: p.baslangic_saati,
      end: p.bitis_saati,
      backgroundColor: p.kategori === 'Maç' ? '#fbbf24' : '#3b82f6',
      textColor: p.kategori === 'Maç' ? '#1e3a8a' : '#ffffff',
      borderColor: p.kategori === 'Maç' ? '#1e3a8a' : 'transparent',
      extendedProps: { detay: p.detay, kategori: p.kategori }
    }));
    setPlanlar(formatli);
  }, []);

  useEffect(() => { planlariGetir(); }, [planlariGetir]);

  const planSil = async (id: string) => {
    if (!confirm("Bu planı silmek istediğine emin misin?")) return;
    const { error } = await supabase.from('planlar').delete().eq('id', id);
    if (!error) {
      setSecilenTarih(null);
      setDuzenlenenPlan(null);
      await planlariGetir();
    }
  };

  const planDuzenleAc = (event: any) => {
    setDuzenlenenPlan({
      id: event.id,
      baslik: event.title.replace('⚽ ', ''),
      detay: event.extendedProps?.detay || "",
      kategori: event.extendedProps?.kategori || "Genel",
      baslangic: event.startStr.split('T')[1]?.substring(0, 5) || "09:00",
      bitis: event.endStr ? event.endStr.split('T')[1]?.substring(0, 5) : "10:00"
    });
    setSecilenTarih(event.startStr.split('T')[0]);
  };

  const handlePlanKaydet = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const startIso = `${secilenTarih}T${formData.get('baslangic')}:00+03:00`;
    const endIso = `${secilenTarih}T${formData.get('bitis')}:00+03:00`;

    const veri = {
      baslik: formData.get('baslik'),
      detay: formData.get('detay'),
      kategori: formData.get('kategori'),
      baslangic_saati: startIso,
      bitis_saati: endIso
    };

    if (duzenlenenPlan?.id) {
      await supabase.from('planlar').update(veri).eq('id', duzenlenenPlan.id);
    } else {
      await supabase.from('planlar').insert([veri]);
    }

    setSecilenTarih(null);
    setDuzenlenenPlan(null);
    await planlariGetir();
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      {/* HEADER: Mobilde daha sıkıştırılmış ve yazı boyutları ayarlı */}
      <header className="bg-white border-b px-4 py-3 md:p-5 flex justify-between items-center max-w-[1500px] mx-auto shadow-sm sticky top-0 z-40">
        <div className="flex items-center gap-2 md:gap-3">
          <CalendarDays className="text-blue-600 w-6 h-6 md:w-8 md:h-8" />
          <h1 className="text-lg md:text-2xl font-extrabold text-slate-900 tracking-tight">Planlarım</h1>
        </div>

        <button
          onClick={() => { if (prompt("Şifre?") === "fb1907") setIsAdmin(true); }}
          className={`flex items-center gap-2 px-4 py-2 md:px-6 md:py-2.5 rounded-full text-white text-sm md:text-base font-bold transition-all shadow-md ${
            isAdmin ? 'bg-green-600 shadow-green-100' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          <LogIn className="w-4 h-4 md:w-5 md:h-5" />
          <span className="hidden xs:inline">{isAdmin ? 'Admin Aktif' : 'Giriş'}</span>
          <span className="xs:hidden">{isAdmin ? '✓' : 'Giriş'}</span>
        </button>
      </header>

      {/* TAKVİM ALANI: Mobilde paddingler minimize edildi */}
      <div className="p-2 md:p-6 max-w-[1500px] mx-auto">
        <div className="bg-white p-2 md:p-6 rounded-2xl md:rounded-3xl shadow-xl border border-slate-100">
          <FullCalendar
            key={planlar.length + (isAdmin ? "admin" : "user")}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale="tr"
            height="auto"
            stickyHeaderDates={true}
            longPressDelay={50} // Mobilde hızlı tepki için
            
            // 📱 MOBİL HEADER AYARI
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridDay' // Mobilde 'week' (Hafta) görünümünü gizlemek alanı rahatlatır
            }}

            buttonText={{
              today: 'Bgn',
              month: 'Ay',
              day: 'Gün'
            }}

            navLinks={true}
            events={planlar}
            eventClick={(info) => isAdmin ? planDuzenleAc(info.event) : alert("Admin girişi gerekli!")}
            dateClick={(info) => {
              if (!isAdmin) return alert("Admin girişi gerekli!");
              setDuzenlenenPlan(null);
              setSecilenTarih(info.dateStr);
            }}
            
            dayCellDidMount={(info) => {
              const cellDate = info.date.toLocaleDateString('en-CA');
              const isMacDay = planlar.some(p => {
                const planDate = new Date(p.start).toLocaleDateString('en-CA');
                return planDate === cellDate && p.extendedProps?.kategori === 'Maç';
              });

              if (isMacDay) {
                info.el.style.setProperty('background-color', '#fffbeb', 'important'); // Mobilde daha yumuşak sarı arka plan
                info.el.style.setProperty('border-top', '4px solid #1e3a8a', 'important');
              }
            }}
          />
        </div>
      </div>

      {/* MODAL: Mobilde tam genişlik ve kaydırma ayarı */}
      {secilenTarih && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-white rounded-t-[2.5rem] md:rounded-[2rem] p-6 md:p-8 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl md:text-2xl font-bold flex items-center gap-3 text-slate-800">
                <Clock3 className="text-blue-600 w-6 h-6 md:w-7 md:h-7" />
                {duzenlenenPlan ? 'Planı Düzenle' : 'Yeni Plan'}
              </h2>
              <button onClick={() => { setSecilenTarih(null); setDuzenlenenPlan(null); }} className="p-2 bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handlePlanKaydet} className="space-y-4 md:space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 ml-1">Plan Başlığı</label>
                <input
                  name="baslik"
                  key={duzenlenenPlan?.id || 'new'}
                  defaultValue={duzenlenenPlan?.baslik || ""}
                  placeholder="Örn: FB - GS Maçı"
                  required
                  className="w-full p-4 border border-slate-200 rounded-xl md:rounded-2xl focus:ring-4 focus:ring-blue-50 outline-none transition-all text-base"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 ml-1">Kategori</label>
                <select
                  name="kategori"
                  defaultValue={duzenlenenPlan?.kategori || "Genel"}
                  className="w-full p-4 border border-slate-200 rounded-xl md:rounded-2xl bg-slate-50 outline-none text-base"
                >
                  <option value="Genel">📌 Genel Plan</option>
                  <option value="Maç">⚽ Maç Günü (Sarı-Lacivert)</option>
                  <option value="İş">💼 İş / Toplantı</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Başlangıç</label>
                  <input name="baslangic" type="time" defaultValue={duzenlenenPlan?.baslangic || "09:00"} className="w-full p-4 border border-slate-200 rounded-xl md:rounded-2xl outline-none text-base" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Bitiş</label>
                  <input name="bitis" type="time" defaultValue={duzenlenenPlan?.bitis || "10:00"} className="w-full p-4 border border-slate-200 rounded-xl md:rounded-2xl outline-none text-base" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 ml-1">Notlar</label>
                <textarea name="detay" defaultValue={duzenlenenPlan?.detay || ""} placeholder="Detay ekleyin..." className="w-full p-4 border border-slate-200 rounded-xl md:rounded-2xl h-24 outline-none resize-none text-base" />
              </div>

              <div className="flex flex-col xs:flex-row gap-3 pt-2">
                {duzenlenenPlan && (
                  <button type="button" onClick={() => planSil(duzenlenenPlan.id)} className="flex-1 bg-red-50 text-red-600 py-4 rounded-xl md:rounded-2xl font-bold hover:bg-red-100 transition-colors order-2 xs:order-1">Sil</button>
                )}
                <button type="submit" className="flex-[2] bg-blue-600 text-white py-4 rounded-xl md:rounded-2xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all order-1 xs:order-2">
                  {duzenlenenPlan ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>

              <button type="button" onClick={() => { setSecilenTarih(null); setDuzenlenenPlan(null); }} className="w-full text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors py-2 md:hidden">Vazgeç</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}