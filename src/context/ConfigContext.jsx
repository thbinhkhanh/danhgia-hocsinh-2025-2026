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

/* ================= CHUẨN HÓA EXAM TYPE ================= */

// Mỗi hoạt động chỉ sử dụng một giá trị duy nhất.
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
  return VALID_EXAM_TYPES.includes(value) ? value : "";
};

const getExamTypeFromConfig = (data = {}) => {
  return normalizeExamType(data.examType) || "ktdk";
};

/* ================= CẤU HÌNH MẶC ĐỊNH ================= */

const defaultConfig = {
  tuan: 1,
  mon: "Tin học",
  login: false,
  hocKy: "Giữa kỳ I",
  namHoc: "2026-2027",
  lop: "",

  examType: "ktdk",

  giaoDien: "dang_nhap",

  timeLimit: 1,
  choXemDiem: false,
  choXemDapAn: false,
  xuatFileBaiLam: false,
  hienThiTenGanDay: false,
  khoaHeThong: false,

  deTuan: 1,
  tenDe: "",

  th_tuan_from: 1,
  th_tuan_to: 9,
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

        const examType = getExamTypeFromConfig(data);

        const normalizedConfig = {
          ...defaultConfig,
          ...data,

          examType,
        };

        // Không tiếp tục sử dụng loaiKiemTra - Loại bỏ các dạng cũ
        delete normalizedConfig.loaiKiemTra;
        delete normalizedConfig.kiemTraDinhKi;
        delete normalizedConfig.baiTapTuan;
        delete normalizedConfig.danhGiaTuan;
        delete normalizedConfig.phieuHocTap;
        delete normalizedConfig.kiemTraBaiCu;
        delete normalizedConfig.onTap;
        delete normalizedConfig.diTimKhoBau;
        delete normalizedConfig.dauTruongTriThuc;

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

      // Chỉ sử dụng một trường examType
      if (
        Object.prototype.hasOwnProperty.call(
          filtered,
          "examType"
        )
      ) {
        filtered.examType =
          normalizeExamType(filtered.examType) || "ktdk";
      }

      // Không lưu loaiKiemTra và các cờ hoạt động cũ
      delete filtered.loaiKiemTra;
      delete filtered.kiemTraDinhKi;
      delete filtered.baiTapTuan;
      delete filtered.danhGiaTuan;
      delete filtered.phieuHocTap;
      delete filtered.kiemTraBaiCu;
      delete filtered.onTap;
      delete filtered.diTimKhoBau;
      delete filtered.dauTruongTriThuc;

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