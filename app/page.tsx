'use client'
import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { CalendarDays, Clock3, LogIn } from 'lucide-react'

export default function TakvimSayfasi() {
  const [secilenTarih, setSecilenTarih] = useState<string | null>(null);
  const [planlar, setPlanlar] = useState<any[]>([]);
  const [duzenlenenPlan, setDuzenlenenPlan] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // 🔹 VERİLERİ GETİR
  const planlariGetir = useCallback(async () => {
    const { data, error } = await supabase.from('planlar').select('*');

    if (error) {
      console.error("Veri çekme hatası:", error);
      return;
    }

    const formatli = data.map(p => ({
      id: String(p.id),
      title: p.kategori === 'Maç' ? `⚽ ${p.baslik}` : p.baslik,
      start: p.baslangic_saati,
      end: p.bitis_saati,
      backgroundColor: p.kategori === 'Maç' ? '#fbbf24' : '#3b82f6',
      textColor: p.kategori === 'Maç' ? '#1e3a8a' : '#ffffff',
      borderColor: p.kategori === 'Maç' ? '#1e3a8a' : 'transparent',
      extendedProps: {
        detay: p.detay,
        kategori: p.kategori
      }
    }));

    setPlanlar(formatli);
  }, []);

  useEffect(() => {
    planlariGetir();
  }, [planlariGetir]);

  // 🔹 SİLME İŞLEMİ
  const planSil = async (id: string) => {
    if (!id) return alert("ID bulunamadı!");
    if (!confirm("Bu planı silmek istediğine emin misin?")) return;

    const { error } = await supabase.from('planlar').delete().eq('id', id);

    if (error) {
      alert("Hata: " + error.message);
    } else {
      setSecilenTarih(null);
      setDuzenlenenPlan(null);
      await planlariGetir();
    }
  };

  // 🔹 DÜZENLEME MODALINI AÇ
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

  // 🔹 KAYDET VE GÜNCELLE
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
      const { error } = await supabase.from('planlar').update(veri).eq('id', duzenlenenPlan.id);
      if (error) alert("Güncelleme hatası: " + error.message);
    } else {
      const { error } = await supabase.from('planlar').insert([veri]);
      if (error) alert("Ekleme hatası: " + error.message);
    }

    setSecilenTarih(null);
    setDuzenlenenPlan(null);
    await planlariGetir();
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-white border-b p-5 flex justify-between items-center max-w-[1500px] mx-auto shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="text-blue-600 w-8 h-8" />
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Planlarım</h1>
        </div>

        <button
          onClick={() => {
            if (prompt("Şifre?") === "fb1907") setIsAdmin(true);
          }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-white font-bold transition-all shadow-md ${
            isAdmin ? 'bg-green-600 shadow-green-100' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          <LogIn className="w-5 h-5" />
          {isAdmin ? 'Admin Aktif' : 'Admin Girişi'}
        </button>
      </header>

      <div className="p-6 max-w-[1500px] mx-auto">
        <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100">
          <FullCalendar
            key={planlar.length + (isAdmin ? "admin" : "user")}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale="tr"
            
            // 🟢 Üst Menü ve Görünüm Seçenekleri
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay'
            }}

            // 🔵 Buton Metinlerini Türkçeleştirme
            buttonText={{
              today: 'Bugün',
              month: 'Ay',
              week: 'Hafta',
              day: 'Gün'
            }}

            navLinks={true} // Gün numaralarına tıklayınca gün detayına gider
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
                info.el.style.setProperty('background-color', '#fbbf24', 'important');
                info.el.style.setProperty('border-top', '5px solid #1e3a8a', 'important');
              }
            }}
          />
        </div>
      </div>

      {/* MODAL PENCERESİ */}
      {secilenTarih && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] p-8 w-full max-w-lg shadow-2xl">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-slate-800">
              <Clock3 className="text-blue-600 w-7 h-7" />
              {duzenlenenPlan ? 'Planı Düzenle' : 'Yeni Plan Oluştur'}
            </h2>

            <form onSubmit={handlePlanKaydet} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1">Plan Başlığı</label>
                <input
                  name="baslik"
                  key={duzenlenenPlan?.id || 'new'}
                  defaultValue={duzenlenenPlan?.baslik || ""}
                  placeholder="Başlık girin..."
                  required
                  className="w-full p-3.5 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-50 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1">Kategori</label>
                <select
                  name="kategori"
                  defaultValue={duzenlenenPlan?.kategori || "Genel"}
                  className="w-full p-3.5 border border-slate-200 rounded-2xl bg-slate-50 outline-none"
                >
                  <option value="Genel">📌 Genel Plan</option>
                  <option value="Maç">⚽ Maç Günü (Sarı-Lacivert)</option>
                  <option value="İş">💼 İş / Toplantı</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 ml-1">Başlangıç</label>
                  <input name="baslangic" type="time" defaultValue={duzenlenenPlan?.baslangic || "09:00"} className="w-full p-3.5 border border-slate-200 rounded-2xl outline-none" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 ml-1">Bitiş</label>
                  <input name="bitis" type="time" defaultValue={duzenlenenPlan?.bitis || "10:00"} className="w-full p-3.5 border border-slate-200 rounded-2xl outline-none" />
                </div>
              </div>

              <textarea name="detay" defaultValue={duzenlenenPlan?.detay || ""} placeholder="Notlar..." className="w-full p-3.5 border border-slate-200 rounded-2xl h-28 outline-none resize-none" />

              <div className="flex gap-3 pt-2">
                {duzenlenenPlan && (
                  <button type="button" onClick={() => planSil(duzenlenenPlan.id)} className="flex-1 bg-red-50 text-red-600 py-4 rounded-2xl font-bold hover:bg-red-100 transition-colors">Sil</button>
                )}
                <button type="submit" className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all">
                  {duzenlenenPlan ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>

              <button type="button" onClick={() => { setSecilenTarih(null); setDuzenlenenPlan(null); }} className="w-full text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors py-2">Vazgeç</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}