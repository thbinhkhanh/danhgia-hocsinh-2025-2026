
import React, { createContext, useState, useEffect, useContext } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";

export const AdminContext = createContext();

// Mỗi hoạt động chỉ sử dụng một giá trị examType chuẩn.
const VALID_EXAM_TYPES = [
  "phieuhoc",
  "baitaptuan",
  "kiemtrabaicu",
  "ontap",
  "ktdk",
  "khobau",
  "dautruong",
  "danhgiatuan",
];

const normalizeExamType = (value) => {
  return VALID_EXAM_TYPES.includes(value) ? value : "ktdk";
};

export const AdminProvider = ({ children }) => {
  const defaultConfig = {
    hocKy: "Giữa kỳ I",
    lop: "",
    mon: "Tin học",
    pass: "",
    timeLimit: 1,

    examType: "ktdk",

    choXemDiem: false,
    choXemDapAn: false,
    xuatFileBaiLam: false,
    tuan: 1,
  };

  const allowedKeys = Object.keys(defaultConfig);

  const storedConfig = JSON.parse(
    localStorage.getItem("adminConfig") || "{}"
  );

  const filteredStored = Object.fromEntries(
    Object.entries(storedConfig).filter(([k]) =>
      allowedKeys.includes(k)
    )
  );

  filteredStored.examType = normalizeExamType(
    filteredStored.examType
  );

  const [config, setConfigState] = useState({
    ...defaultConfig,
    ...filteredStored,
  });

  // Lưu localStorage khi config thay đổi
  useEffect(() => {
    localStorage.setItem("adminConfig", JSON.stringify(config));
  }, [config]);

  // Lấy dữ liệu realtime từ Firestore
  useEffect(() => {
    const docRef = doc(db, "ADMIN", "config");

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (!snapshot.exists()) return;

        const data = snapshot.data();

        const normalizedData = Object.fromEntries(
          Object.entries(data).filter(([k]) =>
            allowedKeys.includes(k)
          )
        );

        normalizedData.examType = normalizeExamType(
          data.examType
        );

        setConfigState((prev) => {
          const hasDiff = allowedKeys.some(
            (key) => prev[key] !== normalizedData[key]
          );

          return hasDiff
            ? { ...prev, ...normalizedData }
            : prev;
        });
      },
      (err) => console.error("❌ Firestore snapshot lỗi:", err)
    );

    return () => unsubscribe();
  }, []);

  // Hàm cập nhật config ADMIN
  const updateAdminConfig = async (newValues) => {
    const filtered = Object.fromEntries(
      Object.entries(newValues).filter(([k]) =>
        allowedKeys.includes(k)
      )
    );

    if ("examType" in filtered) {
      filtered.examType = normalizeExamType(filtered.examType);
    }

    const hasDiff = Object.keys(filtered).some(
      (k) => filtered[k] !== config[k]
    );

    if (!hasDiff) return;

    setConfigState((prev) => ({
      ...prev,
      ...filtered,
    }));

    const docRef = doc(db, "ADMIN", "config");

    try {
      await setDoc(docRef, filtered, { merge: true });
    } catch (err) {
      console.error("❌ Lỗi cập nhật ADMIN config:", err);
    }
  };

  return (
    <AdminContext.Provider
      value={{
        adminConfig: config,
        updateAdminConfig,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdminConfig = () => useContext(AdminContext);
