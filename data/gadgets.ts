export interface GadgetModel {
  id: string;
  name: string;
  // Harga dasar (kondisi terbaik, penyimpanan terkecil).
  basePrice: number;
  // Alamat foto produk. Jika kosong, katalog menampilkan ilustrasi otomatis.
  image?: string;
}

export interface GadgetBrand {
  id: string;
  name: string;
  models: GadgetModel[];
}

