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
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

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

  useEffect(() => {
    if (secilenTarih) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [secilenTarih]);

  const planSil = async (id: string) => {
    if (!confirm("Bu planı silmek istediğine emin misin?")) return;
    await supabase.from('planlar').delete().eq('id', id);
    setSecilenTarih(null);
    setDuzenlenenPlan(null);
    await planlariGetir();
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
    <main className="min-h-screen bg-slate-50 pb-20">
      
      {/* HEADER */}
      <header className="bg-white border-b px-4 py-3 flex justify-between items-center max-w-[1500px] mx-auto shadow-sm sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <CalendarDays className="text-blue-600 w-6 h-6" />
          <h1 className="text-lg font-extrabold text-slate-900">Planlarım</h1>
        </div>

        <button
          onClick={() => { if (prompt("Şifre?") === "fb1907") setIsAdmin(true); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-white text-sm font-bold ${isAdmin ? 'bg-green-600' : 'bg-blue-600'}`}
        >
          <LogIn className="w-4 h-4" />
          {isAdmin ? 'Admin ✓' : 'Giriş'}
        </button>
      </header>

      {/* TAKVİM */}
      <div className="p-1 md:p-6 max-w-[1500px] mx-auto">
        <div className="bg-white p-2 md:p-6 rounded-2xl shadow-xl border">

          <FullCalendar
            key={planlar.length + (isAdmin ? "admin" : "user")}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView={isMobile ? "timeGridDay" : "dayGridMonth"}
            locale="tr"
            height="auto"
            dayMaxEvents={2}
            expandRows={true}

            headerToolbar={
              isMobile
                ? { left: 'prev,next', center: 'title', right: '' }
                : { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridDay' }
            }

            buttonText={{
              today: 'Bugün',
              month: 'Ay',
              day: 'Gün'
            }}

            events={planlar}

            eventContent={(arg) => {
              const title = arg.event.title;
              const shortTitle = title.length > 10 ? title.slice(0, 10) + "…" : title;

              return (
                <div className="text-xs font-semibold truncate">
                  {shortTitle}
                </div>
              );
            }}

            eventClick={(info) => isAdmin ? planDuzenleAc(info.event) : alert("Admin gerekli")}
            dateClick={(info) => {
              if (!isAdmin) return alert("Admin gerekli");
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
                info.el.style.setProperty('background-color', '#fffbeb', 'important');
                info.el.style.setProperty('border-top', '4px solid #1e3a8a', 'important');
              }
            }}
          />
        </div>
      </div>

      {/* FLOATING + BUTTON */}
      <button
        onClick={() => {
          if (!isAdmin) return alert("Admin gerekli");
          const today = new Date().toISOString().split('T')[0];
          setSecilenTarih(today);
        }}
        className="fixed bottom-6 right-6 bg-blue-600 text-white w-14 h-14 rounded-full shadow-lg text-2xl flex items-center justify-center"
      >
        +
      </button>

      {/* MODAL */}
      {secilenTarih && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end md:items-center justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-3xl md:rounded-2xl p-6 max-h-[85vh] overflow-y-auto">

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Clock3 className="w-5 h-5 text-blue-600" />
                {duzenlenenPlan ? 'Düzenle' : 'Yeni Plan'}
              </h2>
              <button onClick={() => { setSecilenTarih(null); setDuzenlenenPlan(null); }}>
                <X />
              </button>
            </div>

            <form onSubmit={handlePlanKaydet} className="space-y-4">
              <input name="baslik" defaultValue={duzenlenenPlan?.baslik || ""} placeholder="Başlık" required className="w-full p-3 border rounded-xl" />

              <select name="kategori" defaultValue={duzenlenenPlan?.kategori || "Genel"} className="w-full p-3 border rounded-xl">
                <option value="Genel">Genel</option>
                <option value="Maç">Maç</option>
                <option value="İş">İş</option>
              </select>

              <div className="grid grid-cols-2 gap-3">
                <input name="baslangic" type="time" defaultValue={duzenlenenPlan?.baslangic || "09:00"} className="p-3 border rounded-xl" />
                <input name="bitis" type="time" defaultValue={duzenlenenPlan?.bitis || "10:00"} className="p-3 border rounded-xl" />
              </div>

              <textarea name="detay" defaultValue={duzenlenenPlan?.detay || ""} placeholder="Detay" className="w-full p-3 border rounded-xl" />

              {duzenlenenPlan && (
                <button type="button" onClick={() => planSil(duzenlenenPlan.id)} className="w-full bg-red-100 text-red-600 p-3 rounded-xl">
                  Sil
                </button>
              )}

              <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-xl">
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}