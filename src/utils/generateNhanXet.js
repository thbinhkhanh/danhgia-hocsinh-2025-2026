
export const generateNhanXet = (
  student,
  subject,
  tongCong = null,
  mucDat = null,
  nhanXetData = null
) => {
  if (!nhanXetData) return student?.nhanXet || "";

  // ===== 1. XÁC ĐỊNH MỨC ĐẠT =====
  let computedMucDat = mucDat;

  if (!computedMucDat && subject === "Tin học" && tongCong != null) {
    computedMucDat =
      tongCong >= 9 ? "T" :
      tongCong >= 5 ? "H" : "C";
  } else if (
    !computedMucDat &&
    subject === "Công nghệ" &&
    student?.thucHanh
  ) {
    const lt = parseFloat(student.lyThuyet);

    computedMucDat = !isNaN(lt)
      ? lt >= 9 ? "T" : lt >= 5 ? "H" : "C"
      : "C";
  }

  if (!computedMucDat) return student?.nhanXet || "";

  // ===== 2. CHUẨN HÓA MỨC NHẬN XÉT =====
  const map = {
    T: "TỐT",
    H: "KHÁ",
    C: "ĐẠT",
  };

  const loai = map[computedMucDat] || "ĐẠT";

  // ===== 3. LẤY DANH SÁCH THEO MỨC =====
  // Hỗ trợ cả dữ liệu đã chuẩn hóa và dữ liệu đọc trực tiếp từ Firestore.
  const getLevelData = (level) => {
    const keys = {
      "TỐT": ["TỐT", "tot"],
      "KHÁ": ["KHÁ", "kha"],
      "ĐẠT": ["ĐẠT", "trungbinh"],
      "YẾU": ["YẾU", "yeu", "CHƯA ĐẠT"],
    };

    const possibleKeys = keys[level] || [level];

    for (const key of possibleKeys) {
      if (nhanXetData?.[key]) {
        return nhanXetData[key];
      }
    }

    return {};
  };

  // ===== 4. LẤY NGẪU NHIÊN NỘI DUNG =====
  const pickRandom = (arr) => {
    if (!Array.isArray(arr) || arr.length === 0) return "";

    const item = arr[Math.floor(Math.random() * arr.length)];

    // Firestore lưu dạng { id, text }
    if (typeof item === "string") return item;

    return item?.text || "";
  };

  const getComment = (level, field) => {
    const levelData = getLevelData(level);
    return pickRandom(levelData?.[field]);
  };

  const isCuoiKy = tongCong > 0;

  // ===== 5. CÔNG NGHỆ =====
  if (subject === "Công nghệ") {
    if (isCuoiKy) {
      const lt = parseFloat(student?.lyThuyet);
      const th = student?.thucHanh;

      const loaiLT = !isNaN(lt)
        ? lt >= 9
          ? "TỐT"
          : lt >= 7
            ? "KHÁ"
            : lt >= 5
              ? "ĐẠT"
              : "YẾU"
        : loai;

      const loaiTH =
        th === "T" ? "TỐT" :
        th === "H" ? "KHÁ" :
        th === "C" ? "YẾU" :
        loai;

      const nxLT = getComment(loaiLT, "lyThuyet");
      const nxTH = getComment(loaiTH, "thucHanh");

      return nxLT && nxTH
        ? `${nxLT}; ${nxTH}`
        : nxLT || nxTH || student?.nhanXet || "";
    }

    return getComment(loai, "lyThuyet") || student?.nhanXet || "";
  }

  // ===== 6. TIN HỌC =====
  const xepLoaiLT = (diem) => {
    const s = Number(diem);

    if (s >= 4.5) return "TỐT";
    if (s >= 3.5) return "KHÁ";
    if (s >= 2.5) return "ĐẠT";

    return "YẾU";
  };

  const xepLoaiTH = (diem) => {
    const s = Number(diem);

    if (s >= 4.5) return "TỐT";
    if (s >= 3.5) return "KHÁ";
    if (s >= 2.5) return "ĐẠT";

    return "YẾU";
  };

  // ===== CUỐI KỲ: LÝ THUYẾT + THỰC HÀNH =====
  if (isCuoiKy) {
    const lt = student?.lyThuyet;
    const th = student?.thucHanh;

    if (
      lt === "" || lt == null ||
      th === "" || th == null
    ) {
      return student?.nhanXet || "";
    }

    const loaiLT = xepLoaiLT(lt);
    const loaiTH = xepLoaiTH(th);

    const nxLT = getComment(loaiLT, "lyThuyet");
    const nxTH = getComment(loaiTH, "thucHanh");

    return nxLT && nxTH
      ? `${nxLT}; ${nxTH}`
      : nxLT || nxTH || student?.nhanXet || "";
  }

  // ===== GIỮA KỲ: CHỈ LẤY LÝ THUYẾT =====
  const lt = student?.lyThuyet;

  if (lt === "" || lt == null) {
    return student?.nhanXet || "";
  }

  const loaiLT = xepLoaiLT(lt);

  return getComment(loaiLT, "lyThuyet") || student?.nhanXet || "";
};
