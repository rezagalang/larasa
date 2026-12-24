import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  const load = () => api<Category[]>("/categories").then(setCategories);

  useEffect(() => {
    api<Category[]>("/categories").then(setCategories).catch((e: Error) => setError(e.message));
  }, []);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal");
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Kategori</h1>
      <form
        className="flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const name = new FormData(form).get("name");
          run(async () => {
            await api("/categories", { name }, "POST");
            form.reset();
          });
        }}
      >
        <Input name="name" placeholder="Nama kategori" minLength={2} required />
        <Button type="submit">Tambah</Button>
      </form>
      {error && <p role="alert">{error}</p>}
      <Table className="max-w-md">
        <TableBody>
          {categories.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.name}</TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => run(() => api(`/categories/${c.id}`, undefined, "DELETE"))}
                >
                  Hapus
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}