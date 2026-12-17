
import React, {
  createContext,
  useState,
  useEffect,
  useContext,
} from "react";

import {
  doc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";

import { db } from "../firebase";

export const ConfigContext = createContext();

/* ================= CHUẨN HÓA LOẠI ĐỀ ================= */

const ACTIVITY_ALIASES = {
  kiemtrabaicu: "kiemtrabaicu",
  kiemTraBaiCu: "kiemtrabaicu",

  phieuhoctap: "phieuhoctap",
  phieuHocTap: "phieuhoctap",

  baitap: "baitap",
  baiTapTuan: "baitap",

  danhgia: "danhgia",
  danhGiaTuan: "danhgia",

  kiemtra: "kiemtra",
  kiemTraDinhKi: "kiemtra",

  ontap: "ontap",
  onTap: "ontap",

  "treasure-map": "treasure-map",
  diTimKhoBau: "treasure-map",

  "knowledge-arena": "knowledge-arena",
  dauTruongTriThuc: "knowledge-arena",
};

const VALID_ACTIVITY_CODES = [
  "kiemtrabaicu",
  "phieuhoctap",
  "baitap",
  "danhgia",
  "kiemtra",
  "ontap",
  "treasure-map",
  "knowledge-arena",
];

const normalizeActivityCode = (value) => {
  if (!value) return "";

  const normalized = ACTIVITY_ALIASES[value] || value;

  return VALID_ACTIVITY_CODES.includes(normalized)
    ? normalized
    : "";
};

const getActivityFromConfig = (data = {}) => {
  const directValue =
    normalizeActivityCode(data.loaiKiemTra) ||
    normalizeActivityCode(data.examType);

  if (directValue) return directValue;

  if (data.kiemTraBaiCu) return "kiemtrabaicu";
  if (data.phieuHocTap) return "phieuhoctap";
  if (data.baiTapTuan) return "baitap";
  if (data.danhGiaTuan) return "danhgia";
  if (data.kiemTraDinhKi) return "kiemtra";
  if (data.onTap) return "ontap";
  if (data.diTimKhoBau) return "treasure-map";
  if (data.dauTruongTriThuc) return "knowledge-arena";

  return "kiemtra";
};

/* ================= CẤU HÌNH MẶC ĐỊNH ================= */

const defaultConfig = {
  tuan: 1,
  mon: "Tin học",
  login: false,
  hocKy: "Giữa kỳ I",
  namHoc: "2026-2027",
  lop: "",

  kiemTraDinhKi: false,
  baiTapTuan: false,
  danhGiaTuan: false,
  phieuHocTap: false,
  kiemTraBaiCu: false,
  onTap: false,
  diTimKhoBau: false,
  dauTruongTriThuc: false,

  examType: "kiemtra",
  loaiKiemTra: "kiemtra",

  giaoDien: "dang_nhap",

  timeLimit: 1,
  choXemDiem: false,
  choXemDapAn: false,
  xuatFileBaiLam: false,
  hienThiTenGanDay: false,
  khoaHeThong: false,

  de: "A",
  deTracNghiem: "",
  deTuan: 1,
  tenDe: "",
  tracNghiem: false,

  th_tuan_from: 1,
  th_tuan_to: 9,

  pass: "",

  knowledgeArenaConfig: {
    duration: 20,
    pointsPerQuestion: 10,
    questionLimit: 5,
  },
};

/* ================= CONFIG PROVIDER ================= */

export const ConfigProvider = ({ children }) => {
  const [config, setConfig] = useState(defaultConfig);

  // Đường dẫn cấu hình gốc của ứng dụng
  const configRef = doc(db, "CONFIG", "config");

  /* ================= ĐỌC FIRESTORE ================= */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      configRef,
      (snapshot) => {
        if (!snapshot.exists()) return;

        const data = snapshot.data();

        const activityCode = getActivityFromConfig(data);

        const normalizedConfig = {
          ...defaultConfig,
          ...data,

          examType: activityCode,
          loaiKiemTra: activityCode,
        };

        setConfig((prev) => {
          const nextConfig = {
            ...prev,
            ...normalizedConfig,
          };

          const hasDiff = Object.keys(nextConfig).some(
            (key) => {
              return (
                JSON.stringify(prev[key]) !==
                JSON.stringify(nextConfig[key])
              );
            }
          );

          return hasDiff ? nextConfig : prev;
        });
      },
      (err) => {
        console.error(
          "❌ Firestore snapshot lỗi:",
          err
        );
      }
    );

    return () => unsubscribe();
  }, []);

  /* ================= CẬP NHẬT CONFIG ================= */

  const updateConfig = async (newValues) => {
    try {
      if (
        !newValues ||
        typeof newValues !== "object" ||
        Array.isArray(newValues)
      ) {
        console.error("❌ Dữ liệu config không hợp lệ");
        return;
      }

      // Giữ nguyên các trường cũ và chỉ cập nhật trường được truyền vào
      const filtered = {
        ...newValues,
      };

      // Đồng bộ mã loại đề
      const hasLoaiKiemTra =
        Object.prototype.hasOwnProperty.call(
          filtered,
          "loaiKiemTra"
        );

      const hasExamType =
        Object.prototype.hasOwnProperty.call(
          filtered,
          "examType"
        );

      if (hasLoaiKiemTra || hasExamType) {
        const activityCode = normalizeActivityCode(
          hasLoaiKiemTra
            ? filtered.loaiKiemTra
            : filtered.examType
        ) || "kiemtra";

        filtered.loaiKiemTra = activityCode;
        filtered.examType = activityCode;
      }

      const newConfig = {
        ...config,
        ...filtered,
      };

      // Cập nhật giao diện ngay
      setConfig(newConfig);

      // Lưu vào Firestore theo cấu trúc gốc
      await setDoc(
        configRef,
        filtered,
        { merge: true }
      );

    } catch (err) {
      console.error(
        "❌ Lỗi khi cập nhật Firestore:",
        err
      );
    }
  };

  return (
    <ConfigContext.Provider
      value={{
        config,
        setConfig: updateConfig,
        updateConfig,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
