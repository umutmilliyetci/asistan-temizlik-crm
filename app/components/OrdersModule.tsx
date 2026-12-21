'use client';

import React, { useState } from 'react';
import { Order, StaffMember, PriceCategory, Customer } from './types';

interface Props {
  ordersList: Order[];
  setOrdersList: React.Dispatch<React.SetStateAction<Order[]>>;
  staffList: StaffMember[];
  priceCategories: PriceCategory[];
  customerList: Customer[];
  setCustomerList: React.Dispatch<React.SetStateAction<Customer[]>>;
  calendarData?: any;
  setCalendarData?: any;
}

type OrderWaTemplateKey = 'confirmation' | 'on_the_way' | 'delivered' | 'custom';

const normalizePhone = (phone?: string) => {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length === 12) return digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) return digits.slice(1);
  return digits;
};

const toWaPhone = (phone?: string) => {
  const norm = normalizePhone(phone);
  return norm ? `90${norm}` : '';
};

const buildOrderWaMessage = (template: OrderWaTemplateKey, order: any) => {
  const name = order?.customerName || 'Değerli Müşterimiz';
  const orderNo = order?.orderNo || 'Sipariş';
  const jobType = order?.jobType || 'Hizmet';
  const date = order?.date || '';
  const priceText = order?.price ? ` (${Number(order.price).toLocaleString('tr-TR')} ₺)` : '';
  const footer =
    '\n\nAsistan Temizlik\nTel: 0542 719 64 69 / 0501 086 20 00\nwww.asistantemizlik.com';

  switch (template) {
    case 'confirmation':
      return `Merhaba ${name}, ${orderNo} numaralı ${jobType} iş emriniz ${date} tarihi için planlanmıştır${priceText}. Detay veya değişiklik için yazabilirsiniz.${footer}`;
    case 'on_the_way':
      return `Merhaba ${name}, ${orderNo} numaralı ${jobType} ekibimiz adresinize doğru yola çıkmıştır. Kısa süre içinde sizde olacağız.${footer}`;
    case 'delivered':
      return `Merhaba ${name}, ${orderNo} numaralı ${jobType} hizmetiniz tamamlanmıştır${priceText}. Bizi tercih ettiğiniz için teşekkür ederiz.${footer}`;
    default:
      return `Merhaba ${name}, ${orderNo} numaralı ${jobType} iş emriniz hakkında bilgilendirme yapmak isteriz.${footer}`;
  }
};

export default function OrdersModule({
  ordersList,
  setOrdersList,
  staffList,
  priceCategories,
  customerList,
  setCustomerList,
  calendarData,
  setCalendarData
}: Props) {
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isQuickCustModalOpen, setIsQuickCustModalOpen] = useState(false);

  const todayISO = new Date().toISOString().split('T')[0];

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [selectedCustId, setSelectedCustId] = useState('');
  const [customerDropdownSearch, setCustomerDropdownSearch] = useState('');
  const [orderDateInput, setOrderDateInput] = useState(todayISO);
  const [jobType, setJobType] = useState('Ev Temizliği');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [staffPayment, setStaffPayment] = useState('');
  const [staffId, setStaffId] = useState('');
  const [status, setStatus] = useState<'Bekliyor' | 'İşlemde' | 'Teslim Edildi' | 'İptal'>('Bekliyor');
  const [desc, setDesc] = useState('');

  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcAddress, setQcAddress] = useState('');
  const [qcError, setQcError] = useState('');

  // --- WHATSAPP BİLGİLENDİRME MODALI ---
  const [waOrder, setWaOrder] = useState<any | null>(null);
  const [waTemplate, setWaTemplate] = useState<OrderWaTemplateKey>('confirmation');
  const [waMessage, setWaMessage] = useState('');

  const isQuantityActive = ['Halı Yıkama', 'Ütü', 'Kuru Temizleme'].includes(jobType);

  const filteredModalCustomers = customerList.filter((c: any) => {
    if (!customerDropdownSearch.trim()) return true;
    const q = customerDropdownSearch.toLocaleLowerCase('tr-TR');
    const qDigits = normalizePhone(customerDropdownSearch);
    return (
      (c.customerNo && c.customerNo.toLocaleLowerCase('tr-TR').includes(q)) ||
      (c.name && c.name.toLocaleLowerCase('tr-TR').includes(q)) ||
      (c.phone &&
        (c.phone.toLocaleLowerCase('tr-TR').includes(q) ||
          (qDigits && normalizePhone(c.phone).includes(qDigits)))) ||
      (c.address && c.address.toLocaleLowerCase('tr-TR').includes(q))
    );
  });

  const openOrderWaModal = (order: any) => {
    const defaultTpl: OrderWaTemplateKey =
      order.orderStatus === 'Teslim Edildi'
        ? 'delivered'
        : order.orderStatus === 'İşlemde'
        ? 'on_the_way'
        : 'confirmation';
    setWaOrder(order);
    setWaTemplate(defaultTpl);
    setWaMessage(buildOrderWaMessage(defaultTpl, order));
  };

  const handleOrderWaTemplateChange = (tpl: OrderWaTemplateKey) => {
    setWaTemplate(tpl);
    if (waOrder) {
      setWaMessage(buildOrderWaMessage(tpl, waOrder));
    }
  };

  const handleSendOrderWa = () => {
    if (!waOrder) return;
    const linkedCust = customerList.find(
      (c: any) =>
        (waOrder.phone && normalizePhone(c.phone) === normalizePhone(waOrder.phone)) ||
        (waOrder.customerName && c.name === waOrder.customerName)
    ) as any;
    const rawPhone = waOrder.phone || linkedCust?.phone;
    const phone = toWaPhone(rawPhone);
    if (!phone) {
      alert('Bu iş emrine bağlı geçerli bir müşteri telefon numarası bulunamadı.');
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(waMessage)}`, '_blank', 'noopener,noreferrer');
    setWaOrder(null);
  };

  const handleOpenNewOrder = () => {
    setEditingOrderId(null);
    setSelectedCustId('');
    setCustomerDropdownSearch('');
    setJobType('Ev Temizliği');
    setQuantity('');
    setPrice('');
    setStaffPayment('');
    setStaffId('');
    setStatus('Bekliyor');
    setDesc('');
    setOrderDateInput(todayISO);
    setIsOrderModalOpen(true);
  };

  const handleQuickCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQcError('');
    if (!qcName.trim()) return;

    const normPhone = normalizePhone(qcPhone);
    if (normPhone.length < 10) {
      setQcError('Lütfen en az 10 haneli geçerli bir telefon numarası girin.');
      return;
    }

    const existing = customerList.find((c: any) => normalizePhone(c.phone) === normPhone) as any;
    if (existing) {
      setQcError(`Bu telefon zaten kayıtlı: ${existing.name} (${existing.customerNo || 'ETK-000'}).`);
      return;
    }

    const existingNumbers = customerList.map((c: any) => {
      const match = (c.customerNo || '').match(/ETK-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    });
    const maxNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0;
    const nextCustomerNo = `ETK-${String(maxNum + 1).padStart(3, '0')}`;
    const newId = Date.now().toString();

    const newCust: any = {
      id: newId,
      customerNo: nextCustomerNo,
      name: qcName.trim(),
      phone: qcPhone.trim(),
      address: qcAddress.trim(),
      serviceArea: 'Ev Temizliği',
      period: 'Yok',
      contactMethod: 'Telefon',
      createdAt: new Date().toLocaleDateString('tr-TR')
    };

    setCustomerList(prev => [newCust, ...prev]);
    setSelectedCustId(newId);
    setCustomerDropdownSearch(newCust.name);
    setIsQuickCustModalOpen(false);
    setQcName('');
    setQcPhone('');
    setQcAddress('');
    setQcError('');
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustId) {
      alert("Lütfen önce arama kutusundan bir müşteri seçin veya 'Yeni Müşteri Ekle' butonuyla müşteri oluşturun!");
      return;
    }

    const selectedCust = customerList.find(c => c.id === selectedCustId);
    if (!selectedCust) return;

    const dateParts = orderDateInput.split('-');
    const formattedDate =
      dateParts.length === 3 ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}` : orderDateInput;

    const syncCalendar = () => {
      if (jobType === 'Ev Temizliği' && staffId && setCalendarData && dateParts.length === 3) {
        const selectedStaff = staffList.find(s => s.id === staffId);
        if (selectedStaff) {
          const calendarDateKey = formattedDate;
          setCalendarData((prev: any) => ({
            ...prev,
            [calendarDateKey]: {
              ...(prev[calendarDateKey] || {}),
              [selectedStaff.name]: {
                status: status === 'Teslim Edildi' ? 'Tamamlandı' : status === 'İşlemde' ? 'İşlemde' : 'Asistan',
                customerName: selectedCust.name,
                jobType: 'Daire',
                duration: 'Tam Gün',
                floor: 'Bilinmiyor',
                rooms: '3+1',
                description: desc || 'Siparişten otomatik eklendi.',
                price: Number(price) || 0,
                staffCost: staffPayment ? Number(staffPayment) : Number(selectedStaff.dailyWage) || 0
              }
            }
          }));
        }
      }
    };

    if (editingOrderId) {
      setOrdersList(prev =>
        prev.map(o =>
          o.id === editingOrderId
            ? {
                ...o,
                date: formattedDate,
                customerName: selectedCust.name,
                phone: selectedCust.phone,
                address: selectedCust.address,
                jobType,
                quantity: isQuantityActive ? Number(quantity) || 0 : undefined,
                description: desc,
                price: Number(price) || 0,
                staffPayment: staffPayment ? Number(staffPayment) : undefined,
                orderStatus: status,
                staffId: staffId || undefined
              }
            : o
        )
      );
      syncCalendar();
    } else {
      const existingOrders = ordersList.map((o: any) => {
        const match = (o.orderNo || '').match(/ZEY-(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      });
      const maxOrderNum = existingOrders.length > 0 ? Math.max(...existingOrders) : 0;
      const nextOrderNo = `ZEY-${String(maxOrderNum + 1).padStart(3, '0')}`;

      const newOrder: any = {
        id: Date.now().toString(),
        orderNo: nextOrderNo,
        date: formattedDate,
        customerName: selectedCust.name,
        phone: selectedCust.phone,
        address: selectedCust.address,
        jobType,
        quantity: isQuantityActive ? Number(quantity) || 0 : undefined,
        description: desc,
        price: Number(price) || 0,
        staffPayment: staffPayment ? Number(staffPayment) : undefined,
        orderStatus: status,
        staffId: staffId || undefined
      };

      setOrdersList(prev => [newOrder, ...prev]);
      syncCalendar();
    }

    setIsOrderModalOpen(false);
  };

  const handleUpdateOrderStatus = (
    id: string,
    newStatus: 'Bekliyor' | 'İşlemde' | 'Teslim Edildi' | 'İptal'
  ) => {
    setOrdersList(prev => prev.map(o => (o.id === id ? { ...o, orderStatus: newStatus } : o)));
  };

  const handleEditOrderClick = (order: any) => {
    const cust = customerList.find(
      c =>
        c.name === order.customerName ||
        (c.phone && order.phone && normalizePhone(c.phone) === normalizePhone(order.phone))
    );
    if (cust) {
      setSelectedCustId(String(cust.id ?? ''));
      setCustomerDropdownSearch(cust.name);
    } else {
      setSelectedCustId('');
      setCustomerDropdownSearch(order.customerName || '');
    }

    let initDate = todayISO;
    if (order.date) {
      const parts = order.date.split('.');
      if (parts.length === 3) {
        initDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }

    setEditingOrderId(order.id);
    setOrderDateInput(initDate);
    setJobType(order.jobType);
    setQuantity(order.quantity ? String(order.quantity) : '');
    setPrice(String(order.price));
    setStaffPayment(
      order.staffPayment !== undefined
        ? String(order.staffPayment)
        : order.fasonCost !== undefined
        ? String(order.fasonCost)
        : ''
    );
    setStaffId(order.staffId || '');
    setStatus(order.orderStatus as any);
    setDesc(order.description || '');
    setIsOrderModalOpen(true);
  };

  const handleDeleteOrder = (id: string) => {
    if (confirm('Bu iş emrini tamamen silmek istediğinize emin misiniz? (Bu işlem geri alınamaz!)')) {
      setOrdersList(prev => prev.filter(o => o.id !== id));
    }
  };

  const activeOrders = ordersList.filter(o => o.orderStatus !== 'Teslim Edildi' && o.orderStatus !== 'İptal');
  const pastOrders = ordersList.filter(o => o.orderStatus === 'Teslim Edildi' || o.orderStatus === 'İptal');
  const selectedCustomerObj = customerList.find(c => c.id === selectedCustId) as any;

  return (
    <div className="space-y-6 pt-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 relative z-10">
        <div>
          <h2 className="text-xl font-black text-slate-900">İş Emirleri & Siparişler</h2>
          <p className="text-xs font-medium text-slate-500 mt-1">
            Sipariş (ZEY) numaraları otomatik verilir ve takipleşir.
          </p>
        </div>
        <button
          onClick={handleOpenNewOrder}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-sm font-black shadow-lg shadow-teal-600/20 transition-all cursor-pointer"
        >
          + Yeni Sipariş (İş Emri) Oluştur
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              Devam Eden Aktif İşler ({activeOrders.length})
            </h3>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {activeOrders.map((o: any) => {
              const assignedStaff = o.staffId ? staffList.find(s => s.id === o.staffId) : null;

              return (
                <div
                  key={o.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white transition-all shadow-sm flex flex-col gap-4"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-teal-900 text-teal-50 shadow-sm">
                          {o.orderNo || 'ZEY-000'}
                        </span>
                        <span className="font-black text-base text-slate-900 line-clamp-1">{o.customerName}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600 pt-1">
                        <span className="bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700">
                          {o.jobType}
                        </span>
                        <span className="text-slate-400">|</span>
                        <span>📅 {o.date}</span>
                        {assignedStaff && (
                          <span className="bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded border border-indigo-200 shadow-sm ml-1 flex items-center gap-1">
                            👤 {assignedStaff.name}
                          </span>
                        )}
                      </div>

                      {(o.phone || o.address) && (
                        <div className="text-[11px] text-slate-500 font-medium pt-1 space-y-0.5">
                          {o.phone && <p>📱 {o.phone}</p>}
                          {o.address && <p className="line-clamp-1">📍 {o.address}</p>}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-sm font-black text-teal-700 bg-teal-100 px-3 py-1.5 rounded-xl border border-teal-200">
                        {(o.price || 0).toLocaleString('tr-TR')} ₺
                      </span>
                      {o.staffPayment ? (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                          Maliyet: {o.staffPayment.toLocaleString('tr-TR')} ₺
                        </span>
                      ) : null}
                      {o.quantity ? (
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                          Adet/m²: {o.quantity}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {o.description && (
                    <div className="text-[11px] font-medium text-amber-800 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200/50 line-clamp-2">
                      <span className="font-bold mr-1">Not:</span>
                      {o.description}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/60">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, 'Bekliyor')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer ${
                          o.orderStatus === 'Bekliyor'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        Bekliyor
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, 'İşlemde')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer ${
                          o.orderStatus === 'İşlemde'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        İşlemde
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, 'Teslim Edildi')}
                        className="px-3 py-1.5 rounded-lg text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-200 transition-all cursor-pointer"
                      >
                        ✔ Teslim Et
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openOrderWaModal(o)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold cursor-pointer shadow-sm"
                        title="WhatsApp Bilgilendirme"
                      >
                        💬 WP
                      </button>
                      <button
                        onClick={() => handleEditOrderClick(o)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-xs cursor-pointer shadow-sm"
                        title="Düzenle"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteOrder(o.id)}
                        className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-600 flex items-center justify-center text-xs cursor-pointer shadow-sm"
                        title="Sil"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {activeOrders.length === 0 && (
              <div className="text-center py-10 text-slate-400 text-xs font-medium border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                Şu an devam eden aktif bir iş emriniz bulunmuyor.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-400"></span>
              Geçmiş / Tamamlanan İşler ({pastOrders.length})
            </h3>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {pastOrders.map((o: any) => {
              const assignedStaff = o.staffId ? staffList.find(s => s.id === o.staffId) : null;

              return (
                <div
                  key={o.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 opacity-80 hover:opacity-100 transition-opacity shadow-sm"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded">
                          {o.orderNo || 'ZEY-000'}
                        </span>
                        <span className="font-bold text-sm text-slate-800 line-clamp-1">{o.customerName}</span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 flex flex-wrap items-center gap-2">
                        <span>{o.jobType}</span>
                        <span>•</span>
                        <span>{o.date}</span>
                        {assignedStaff && (
                          <span className="text-[10px] font-bold text-indigo-600">(👤 {assignedStaff.name})</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-xs font-black text-slate-700">
                        {(o.price || 0).toLocaleString('tr-TR')} ₺
                      </span>
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider ${
                          o.orderStatus === 'İptal' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-1.5 pt-2 mt-2 border-t border-slate-200/50">
                    <button
                      type="button"
                      onClick={() => openOrderWaModal(o)}
                      className="px-2 py-1 rounded bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-[10px] font-bold text-emerald-700 cursor-pointer"
                    >
                      💬 WP
                    </button>
                    <button
                      onClick={() => handleEditOrderClick(o)}
                      className="px-2 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-slate-600 cursor-pointer"
                    >
                      Geri Al / Düzenle
                    </button>
                    <button
                      onClick={() => handleDeleteOrder(o.id)}
                      className="px-2 py-1 rounded bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[10px] font-bold text-rose-600 cursor-pointer"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              );
            })}
            {pastOrders.length === 0 && (
              <div className="text-center py-10 text-slate-400 text-xs font-medium border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                Henüz tamamlanmış veya iptal edilmiş bir iş emriniz yok.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* İŞ EMRİ MODALI (MOBİL SCROLL KİLİTSİZ + ARAMALI MÜŞTERİ SEÇİMİ) */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-black text-slate-900">
                {editingOrderId ? 'İş Emrini Düzenle' : 'Yeni İş Emri Aç'}
              </h3>
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form id="order-form" onSubmit={handleSaveOrder} className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="flex justify-between items-center gap-2">
                  <label className="text-xs font-extrabold text-slate-700">Müşteri Seçin (Aramalı) *</label>
                  {!editingOrderId && (
                    <button
                      type="button"
                      onClick={() => {
                        setQcError('');
                        setIsQuickCustModalOpen(true);
                      }}
                      className="text-[11px] font-black bg-purple-100 text-purple-700 px-3 py-1.5 rounded-lg shadow-sm hover:bg-purple-200 transition-colors cursor-pointer shrink-0"
                    >
                      ➕ Yeni Müşteri Ekle
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="İsim, telefon veya ETK no ile ara..."
                    value={customerDropdownSearch}
                    onChange={e => setCustomerDropdownSearch(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold outline-none focus:border-teal-600 bg-white"
                  />
                  {customerDropdownSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerDropdownSearch('');
                        setSelectedCustId('');
                      }}
                      className="absolute right-2.5 top-2 text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {filteredModalCustomers.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">Eşleşen müşteri bulunamadı.</div>
                  ) : (
                    filteredModalCustomers.map((c: any) => {
                      const isSelected = c.id === selectedCustId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCustId(c.id);
                            setCustomerDropdownSearch(c.name);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex justify-between items-center cursor-pointer transition-colors ${
                            isSelected ? 'bg-teal-50 text-teal-900 font-black' : 'hover:bg-slate-50 text-slate-700 font-bold'
                          }`}
                        >
                          <span className="truncate">
                            [{c.customerNo || 'ETK-000'}] {c.name} {c.phone ? `• ${c.phone}` : ''}
                          </span>
                          {isSelected && <span className="text-teal-600 ml-2 shrink-0">✓</span>}
                        </button>
                      );
                    })
                  )}
                </div>

                {selectedCustomerObj && (
                  <div className="text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3 py-1.5">
                    Seçili: {selectedCustomerObj.name} ({selectedCustomerObj.phone || 'Tel yok'})
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">İşlem Tarihi</label>
                  <input
                    type="date"
                    value={orderDateInput}
                    onChange={e => setOrderDateInput(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-teal-600 cursor-pointer"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Hizmet Türü</label>
                  <select
                    value={jobType}
                    onChange={e => setJobType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-teal-600 cursor-pointer"
                  >
                    <option value="Ev Temizliği">Ev Temizliği</option>
                    <option value="Ütü">Ütü</option>
                    <option value="Halı Yıkama">Halı Yıkama</option>
                    <option value="Koltuk Yıkama">Koltuk Yıkama</option>
                    <option value="Kuru Temizleme">Kuru Temizleme</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Atanacak Personel</label>
                  <select
                    value={staffId}
                    onChange={e => setStaffId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-teal-600 cursor-pointer"
                  >
                    <option value="">-- Personel Seç --</option>
                    {staffList.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">İşlem Durumu</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-teal-600 cursor-pointer bg-slate-50"
                  >
                    <option value="Bekliyor">Bekliyor</option>
                    <option value="İşlemde">İşlemde (Halı Yıkanıyor vb.)</option>
                    <option value="Teslim Edildi">Teslim Edildi (Geçmişe Atar)</option>
                    <option value="İptal">İptal Edildi (Geçmişe Atar)</option>
                  </select>
                </div>
              </div>

              {!editingOrderId && jobType === 'Ev Temizliği' && staffId && (
                <div className="text-[10px] text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 font-bold">
                  ✨ Bu sipariş onaylandığında otomatik olarak seçili tarihteki saha takvimine eklenecektir.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`p-2.5 rounded-xl transition-all ${
                    isQuantityActive ? 'bg-teal-50/50 border border-teal-200' : 'bg-slate-100 border border-slate-200 opacity-60'
                  }`}
                >
                  <label className="text-xs font-bold text-slate-700">Toplam m² / Adet</label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(e.target.value)}
                    disabled={!isQuantityActive}
                    placeholder={isQuantityActive ? 'Değer Giriniz' : 'Bu hizmette kapalı'}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-bold mt-1 disabled:bg-slate-100 outline-none focus:border-teal-600"
                  />
                </div>

                <div className="p-2.5 bg-teal-50/30 rounded-xl border border-teal-100">
                  <label className="text-xs font-black text-teal-900">Müşteri Fiyatı (₺) *</label>
                  <input
                    type="number"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-teal-300 text-xs font-bold mt-1 outline-none focus:border-teal-600 bg-white"
                    required
                  />
                </div>

                <div className="p-2.5 bg-rose-50/30 rounded-xl border border-rose-100">
                  <label className="text-xs font-black text-rose-900">Personel/Fason Ödemesi</label>
                  <input
                    type="number"
                    value={staffPayment}
                    onChange={e => setStaffPayment(e.target.value)}
                    placeholder="Örn: 1500"
                    className="w-full p-2.5 rounded-xl border border-rose-300 text-xs font-bold mt-1 outline-none focus:border-rose-600 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">İş Emri Notu / Açıklama</label>
                <input
                  type="text"
                  placeholder="Örn: Sabah erken gidilecek..."
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-teal-600"
                />
              </div>
            </form>

            <div className="p-4 sm:p-5 border-t border-slate-100 flex gap-2 shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(false)}
                className="w-1/3 py-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                form="order-form"
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-xs font-extrabold shadow-lg hover:from-teal-700 hover:to-cyan-700 transition-all cursor-pointer"
              >
                {editingOrderId ? '💾 Değişiklikleri Kaydet' : 'Kaydet ve ZEY Numarası Al'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HIZLI MÜŞTERİ EKLEME MODALI */}
      {isQuickCustModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[60] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 shrink-0">
              <h3 className="text-base font-black text-purple-900">Hızlı Müşteri Ekle</h3>
            </div>
            <form id="quick-cust-form" onSubmit={handleQuickCustomerSubmit} className="p-5 space-y-3 overflow-y-auto overscroll-contain flex-1">
              {qcError && (
                <div className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  ⚠️ {qcError}
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-700">Ad Soyad *</label>
                <input
                  type="text"
                  value={qcName}
                  onChange={e => setQcName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-purple-600"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Telefon (Benzersiz) *</label>
                <input
                  type="text"
                  value={qcPhone}
                  onChange={e => {
                    setQcPhone(e.target.value);
                    if (qcError) setQcError('');
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-purple-600"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Adres</label>
                <input
                  type="text"
                  value={qcAddress}
                  onChange={e => setQcAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold mt-1 outline-none focus:border-purple-600"
                />
              </div>
            </form>
            <div className="p-4 border-t border-slate-100 flex gap-2 shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setIsQuickCustModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                form="quick-cust-form"
                className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
              >
                Kaydet ve Seç
              </button>
            </div>
          </div>
        </div>
      )}

      {/* İŞ EMRİ WHATSAPP BİLGİLENDİRME MODALI */}
      {waOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900">💬 WhatsApp İş Emri Bilgilendirme</h3>
                <p className="text-xs text-slate-500">
                  {waOrder.orderNo || 'Sipariş'} • {waOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWaOrder(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto overscroll-contain flex-1">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['confirmation', 'Randevu Onayı'],
                    ['on_the_way', 'Yola Çıktık'],
                    ['delivered', 'Teslim & Tahsilat'],
                    ['custom', 'Özel Mesaj']
                  ] as [OrderWaTemplateKey, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleOrderWaTemplateChange(key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                      waTemplate === key
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Mesaj Metni</label>
                <textarea
                  rows={7}
                  value={waMessage}
                  onChange={e => setWaMessage(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-slate-200 text-xs font-medium mt-1.5 outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex gap-2 shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setWaOrder(null)}
                className="w-1/3 py-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={handleSendOrderWa}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
              >
                WhatsApp&apos;ta Aç →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
