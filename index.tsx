import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HomeChatsStyled } from './style';
import { Modal, Select } from '@/Components/ui';
import { API } from "@/service/api";
import { ChatProfileIcon } from '@/assets/icons';
import MoreSvg from '../../../../assets/icons/more.svg';

const HomeChats: React.FC = () => {
  interface NormalizedUser {
    id: number | null;
    full_name: string;
    role?: string;
    phone?: string;
    avatar?: string;
    raw?: any;
  }

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMiniModalOpen, setIsMiniModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const [masulId, setMasulId] = useState<number | null>(null);
  const [navbatchiId, setNavbatchiId] = useState<number | null>(null);
  const [yordamchiId, setYordamchiId] = useState<number | null>(null);

  const [bulkMasulId, setBulkMasulId] = useState<number | null>(null);
  const [bulkNavbatchiId, setBulkNavbatchiId] = useState<number | null>(null);
  const [bulkYordamchiId, setBulkYordamchiId] = useState<number | null>(null);

  const [selectedNavbatchi, setSelectedNavbatchi] = useState<NormalizedUser[]>([]);
  const [comment, setComment] = useState('');
  const [replaceId, setReplaceId] = useState<number | null>(null);
  const [newNavbatchiId, setNewNavbatchiId] = useState<number | null>(null);
  
  const ROLE_ORDER: Record<string, number> = {
  "Responsible": 1,
  "Supervisor": 2,
  "Supervisor Assistant": 3,
};


  // 🔹 Querylar
  const { data: usersRaw = [], isLoading, isError } = useQuery({
    queryKey: ['getNavbatchi'],
    queryFn: API.getNavbatchi,
  });

  const { data: assignedNavbatchiRaw = [], isLoading: isAssignedLoading, refetch } = useQuery({
    queryKey: ['getAllNavbatchi'],
    queryFn: API.GetAllNavbatchi,
  });

useEffect(() => {
  const normalized: NormalizedUser[] = (assignedNavbatchiRaw ?? []).map((item: any) => {
    const source = item.user ?? item;
    return {
      id: source?.id ?? null,
      full_name: source?.full_name ?? "Ism topilmadi",
      role: item.role,
      phone: source?.phone_number,
      avatar: source?.picture,
      raw: item,
    };
  });
    const sorted = normalized
    .filter(x => x.id !== null)
    .sort((a, b) => (ROLE_ORDER[a.role ?? ""] || 99) - (ROLE_ORDER[b.role ?? ""] || 99));

  setSelectedNavbatchi(sorted);
}, [assignedNavbatchiRaw]);

  if (isError) return <p>Xatolik yuz berdi</p>;
  if (isLoading || isAssignedLoading) return <p>Yuklanmoqda...</p>;

  const safeId = (v: any) => (v == null ? null : Number(v));
  const getOptions = (exclude: (number | null)[]) =>
    (usersRaw ?? [])
      .filter((u: any) => !exclude.includes(safeId(u.id)))
      .map((u: any) => ({ value: Number(u.id), label: u.full_name ?? "Ism topilmadi", raw: u }));

  // ---------- First Modal ----------
  const openModal = () => {
    if (selectedNavbatchi.length >= 3) {
      alert("Siz faqat 3 ta navbatchi qo'shishingiz mumkin!");
      return;
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setMasulId(null);
    setNavbatchiId(null);
    setYordamchiId(null);
  };

  const handleSaveFirstModal = async () => {
    const selectedIds = [masulId, navbatchiId, yordamchiId].filter(Boolean) as number[];
    if (selectedIds.length === 0) {
      alert("Iltimos, kamida bitta foydalanuvchi tanlang!");
      return;
    }
    if (new Set(selectedIds).size !== selectedIds.length) {
      alert("Bir xil odamni turli rollarga tayinlab bo'lmaydi!");
      return;
    }

    const roles = ["Responsible", "Supervisor", "Supervisor Assistant"];
    const payload: any = {
      users: selectedIds.map((id, index) => ({
        id: id,
        role: roles[index],
      })),
    };

    try {
      await API.addNavbatchi(payload);
      await refetch();
      closeModal();
      alert("Navbatchilar muvaffaqiyatli qo'shildi!");
    } catch {
      alert("Xatolik: navbatchi qo'shilmadi");
    }
  };

  // ---------- Mini Modal ----------
  const handleCardClick = (nav: NormalizedUser) => {
    setReplaceId(nav.raw?.id ?? null);
    setIsMiniModalOpen(true);
  };

  const closeMiniModal = () => {
    setIsMiniModalOpen(false);
    setComment('');
    setNewNavbatchiId(null);
  };

const handleReplace = async () => {
  if (!replaceId || !newNavbatchiId) {
    alert("Iltimos, yangi navbatchi tanlang!");
    return;
  }
  try {
    await API.updateNavbatchi(replaceId, { user_id: newNavbatchiId, comment: comment || "" });

    // 🔥 Local state update
    setSelectedNavbatchi(prev =>
      prev.map(u =>
        u.raw?.id === replaceId
          ? { ...u, id: newNavbatchiId, full_name: usersRaw.find((usr: any) => usr.id === newNavbatchiId)?.full_name ?? "Ism topilmadi" }
          : u
      )
    );

    await refetch(); // serverni ham yangilab kelish
    closeMiniModal();
    alert("Navbatchi muvaffaqiyatli o'zgartirildi!");
  } catch {
    alert("Xatolik: navbatchi o'zgartirilmadi");
  }
};


  const handleDelete = async () => {
    if (!replaceId) return;
    if (!window.confirm("Rostdan ham bu navbatchini o‘chirmoqchimisiz?")) return;
    try {
      await API.deleteNavbatchi(replaceId);
      await refetch();
      closeMiniModal();
      alert("Navbatchi muvaffaqiyatli o'chirildi!");
    } catch {
      alert("Xatolik: navbatchi o'chirilmadi");
    }
  };

  // ---------- Bulk Modal ----------
  const openBulkModal = () => {
    // ⚡ Endi alert chiqarmaydi, faqat mavjudlarni yuklaydi
    const resp = selectedNavbatchi.find(u => u.role === "Responsible");
    const sup = selectedNavbatchi.find(u => u.role === "Supervisor");
    const asst = selectedNavbatchi.find(u => u.role === "Supervisor Assistant");

    setBulkMasulId(resp?.id ?? null);
    setBulkNavbatchiId(sup?.id ?? null);
    setBulkYordamchiId(asst?.id ?? null);
    setIsBulkModalOpen(true);
  };

  const closeBulkModal = () => {
    setIsBulkModalOpen(false);
    setBulkMasulId(null);
    setBulkNavbatchiId(null);
    setBulkYordamchiId(null);
  };

  const handleSaveBulkModal = async () => {
    if (!bulkMasulId && !bulkNavbatchiId && !bulkYordamchiId) {
      alert("Kamida bitta foydalanuvchi tanlashingiz kerak!");
      return;
    }
    const selectedIds = [bulkMasulId, bulkNavbatchiId, bulkYordamchiId].filter(Boolean) as number[];
    if (new Set(selectedIds).size !== selectedIds.length) {
      alert("Bir xil foydalanuvchini turli rollarga tayinlab bo‘lmaydi!");
      return;
    }

    const roles = ["Responsible", "Supervisor", "Supervisor Assistant"];
    const payload = {
      users: selectedIds.map((id, index) => ({
        assigned_supervisor_id: selectedNavbatchi[index]?.raw?.assigned_supervisor_id ?? null,
        role: roles[index],
        user_id: id,
      })),
    };

    try {
      await API.BulkNavbatchi(payload);
      await refetch();
      closeBulkModal();
      alert("Bulk navbatchi muvaffaqiyatli yangilandi!");
    } catch (err) {
      console.error(err);
      alert("Xatolik: bulk navbatchi yangilanmadi");
    }
  };

  return (
    <HomeChatsStyled>
      {/* First Modal */}
      <Modal open={isModalOpen} onCancel={closeModal} onOk={handleSaveFirstModal}>
        <h2>Navbatchi qo'shish</h2>
        <Select placeholder="Masul" value={masulId ?? undefined} onChange={(val: any) => setMasulId(val)} options={getOptions([navbatchiId, yordamchiId])} />
          <br />
        <Select placeholder="Navbatchi" value={navbatchiId ?? undefined} onChange={(val: any) => setNavbatchiId(val)} options={getOptions([masulId, yordamchiId])} />
          <br />
        <Select placeholder="Navbatchi yordamchisi" value={yordamchiId ?? undefined} onChange={(val: any) => setYordamchiId(val)} options={getOptions([masulId, navbatchiId])} />
          <br />
      </Modal>

      {/* Mini Modal */}
      <Modal open={isMiniModalOpen} onCancel={closeMiniModal} footer={null}>
        <h3>Navbatchini almashtirish</h3>
        <br />
        <Select placeholder="Yangi navbatchi" value={newNavbatchiId ?? undefined} onChange={(val: any) => setNewNavbatchiId(val)} options={getOptions(selectedNavbatchi.map(s => s.id))} />
          <br />
        <textarea placeholder="Izoh" value={comment} onChange={(e) => setComment(e.target.value)} />
          <br />
        <button style={{background: "purple"}} onClick={handleReplace}>Almashtirish</button>
        <br />
        <button style={{background: "red"}} onClick={handleDelete}>O‘chirish</button>
        <br />
      </Modal>

      {/* Bulk Modal */}
      <Modal open={isBulkModalOpen} onCancel={closeBulkModal} onOk={handleSaveBulkModal}>
        <h2>Bulk Navbatchi</h2>
        <Select placeholder="Responsible" value={bulkMasulId ?? undefined} onChange={(val: any) => setBulkMasulId(val)} options={getOptions([bulkNavbatchiId, bulkYordamchiId])} />
        <Select placeholder="Supervisor" value={bulkNavbatchiId ?? undefined} onChange={(val: any) => setBulkNavbatchiId(val)} options={getOptions([bulkMasulId, bulkYordamchiId])} />
        <Select placeholder="Assistant" value={bulkYordamchiId ?? undefined} onChange={(val: any) => setBulkYordamchiId(val)} options={getOptions([bulkMasulId, bulkNavbatchiId])} />
      </Modal>

      {/* Cards */}
      <div className="chat-card-wrapper">
        {selectedNavbatchi.length > 0 && (
          <div className="more-img-wrapper">
            <img onClick={openBulkModal} className="more-img" src={MoreSvg} alt="more" />
          </div>
        )}
        {selectedNavbatchi.map((person, index) => (
          <div key={person.id ?? index} className="chat-card" onClick={() => handleCardClick(person)}>
            <img src={person.avatar || ChatProfileIcon} alt="avatar" />
            <h2>{person.full_name}</h2>
            <p>{person.role ?? 'Rol topilmadi'}</p>
            <span>{person.phone ?? '+998 71 234 56 78'}</span>
          </div>
        ))}
      </div>

      {selectedNavbatchi.length === 0 && (
        <div className="ContactAddButton" onClick={openModal}>
          <button className="add-user-btn">+<br />Qo'shish</button>
        </div>
      )}
    </HomeChatsStyled>
  );
};

export default HomeChats;
