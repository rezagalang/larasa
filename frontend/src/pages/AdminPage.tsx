import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api";
import { rupiah, type Category, type Product } from "../lib/types";

const loadCatalog = () =>
  Promise.all([api<Category[]>("/categories"), api<Product[]>("/products")]);

export default function AdminPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState("");

  function show([newCategories, newProducts]: [Category[], Product[]]) {
    setCategories(newCategories);
    setProducts(newProducts);
  }

  useEffect(() => {
    loadCatalog().then(show).catch((err: Error) => setError(err.message));
  }, []);

  // jalankan aksi, muat ulang data, tampilkan error
  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      show(await loadCatalog());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
      return false;
    }
  }

  return (
    <main>
      <Link to="/">← Toko</Link>
      <h1>Admin Larasa</h1>
      {error && <p role="alert">{error}</p>}

      <h2>Kategori</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const name = new FormData(form).get("name");
          if (await run(() => api("/categories", { name }, "POST"))) form.reset();
        }}
      >
        <input name="name" placeholder="Nama kategori" minLength={2} required />
        <button>Tambah</button>
      </form>
      <ul>
        {categories.map((c) => (
          <li key={c.id}>
            {c.name}{" "}
            <button onClick={() => run(() => api(`/categories/${c.id}`, undefined, "DELETE"))}>
              Hapus
            </button>
          </li>
        ))}
      </ul>

      <h2>{editing ? "Edit produk" : "Produk baru"}</h2>
      <form
        key={editing?.id ?? "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const body = {
            name: data.get("name"),
            description: data.get("description"),
            price: Number(data.get("price")),
            stock: Number(data.get("stock")),
            imageUrl: data.get("imageUrl") || null,
            categoryId: data.get("categoryId"),
          };
          const saved = await run(() =>
            editing
              ? api(`/products/${editing.id}`, body, "PUT")
              : api("/products", body, "POST"),
          );
          if (saved) {
            form.reset();
            setEditing(null);
          }
        }}
      >
        <input name="name" placeholder="Nama produk" defaultValue={editing?.name} required />
        <textarea name="description" placeholder="Deskripsi" defaultValue={editing?.description} />
        <input name="price" type="number" min={1} placeholder="Harga" defaultValue={editing?.price} required />
        <input name="stock" type="number" min={0} placeholder="Stok" defaultValue={editing?.stock} required />
        <input name="imageUrl" type="url" placeholder="URL gambar (opsional)" defaultValue={editing?.imageUrl ?? ""} />
        <select name="categoryId" defaultValue={editing?.categoryId ?? ""} required>
          <option value="" disabled>
            Pilih kategori
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button>Simpan</button>
        {editing && (
          <button type="button" onClick={() => setEditing(null)}>
            Batal
          </button>
        )}
      </form>
      <ul>
        {products.map((p) => (
          <li key={p.id}>
            {p.name} ({p.category.name}), {rupiah(p.price)}, stok {p.stock}{" "}
            <button onClick={() => setEditing(p)}>Edit</button>{" "}
            <button
              onClick={() => {
                if (confirm(`Hapus ${p.name}?`)) {
                  run(() => api(`/products/${p.id}`, undefined, "DELETE"));
                }
              }}
            >
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}