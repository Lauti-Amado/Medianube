"use client";

import { useEffect, useRef, useState } from "react";
import Button from "../../src/src/components/ui/Button";
import {
  UNIDADES_INGREDIENTE,
  UNIDADES_PRODUCTO,
  guardarProducto,
  idDesdeNombre,
  type IngredienteReceta,
  type UnidadIngrediente,
  type UnidadProducto,
} from "../../lib/precios";

interface Props {
  open: boolean;
  onClose: () => void;
  onGuardado: (detalle: { productoID: string; nombre: string; precioActual: number; unidadProducto: UnidadProducto }) => void;
}

interface IngredienteForm {
  nombre: string;
  cantidad: string;
  unidad: UnidadIngrediente;
}

const campo: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6 };
const vacio = (): IngredienteForm => ({ nombre: "", cantidad: "", unidad: "kg" });

function parsearIngredientes(filas: IngredienteForm[]): { ok: IngredienteReceta[] } | { error: string } {
  const ok: IngredienteReceta[] = [];
  for (const fila of filas) {
    const nombre = fila.nombre.trim();
    const cantidadRaw = fila.cantidad.trim();
    if (!nombre && !cantidadRaw) continue;
    if (!nombre || !cantidadRaw) {
      return { error: "Completá nombre y cantidad de cada ingrediente, o borralo." };
    }
    const cantidad = Number(cantidadRaw.replace(",", "."));
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      return { error: "La cantidad de cada ingrediente tiene que ser mayor a 0." };
    }
    ok.push({ nombre, cantidad, unidad: fila.unidad });
  }
  return { ok };
}

/**
 * Modal para cargar un producto (POST /productos) y, si hay ingredientes, su receta.
 * Misma estética que el de registrar venta en /demanda.
 */
export default function FormularioProducto({ open, onClose, onGuardado }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [unidad, setUnidad] = useState<UnidadProducto>("kg");
  const [ingredientes, setIngredientes] = useState<IngredienteForm[]>([vacio()]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const productoID = idDesdeNombre(nombre);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setNombre("");
    setPrecio("");
    setUnidad("kg");
    setIngredientes([vacio()]);
    setError(null);
  }, [open]);

  function cambiarIngrediente(i: number, cambio: Partial<IngredienteForm>) {
    setIngredientes((prev) => prev.map((fila, j) => (j === i ? { ...fila, ...cambio } : fila)));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const precioActual = Number(precio.replace(",", "."));
    if (!nombre.trim()) {
      setError("Escribí el nombre del producto.");
      return;
    }
    if (!productoID) {
      setError("El nombre no genera un identificador válido.");
      return;
    }
    if (!Number.isFinite(precioActual) || precioActual <= 0) {
      setError("El precio tiene que ser un número mayor a 0.");
      return;
    }
    const receta = parsearIngredientes(ingredientes);
    if ("error" in receta) {
      setError(receta.error);
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const { productoID: id } = await guardarProducto({
        nombre: nombre.trim(),
        precioActual,
        unidadProducto: unidad,
        ingredientes: receta.ok,
      });
      onGuardado({ productoID: id, nombre: nombre.trim(), precioActual, unidadProducto: unidad });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el producto.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="producto-titulo"
      style={{ width: "min(520px, calc(100vw - 32px))", maxHeight: "calc(100vh - 48px)", overflowY: "auto" }}
      onCancel={(e) => {
        e.preventDefault();
        if (!guardando) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !guardando) onClose();
      }}
    >
      <h2 id="producto-titulo">Agregar producto</h2>
      <p className="dialog-text">Se guarda en el catálogo. Si cargás la receta, también se usa para calcular el costo.</p>

      <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
        <label style={campo}>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Nombre</span>
          <input
            id="producto-nombre"
            type="text"
            className="input"
            placeholder="ej. Torta de ricota"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={guardando}
            required
          />
          {productoID && (
            <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
              identificador: {productoID}
            </span>
          )}
        </label>

        <label style={campo}>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Precio actual</span>
          <input
            id="producto-precio"
            type="number"
            className="input"
            min={1}
            step="0.01"
            inputMode="decimal"
            placeholder="ej. 1500"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            disabled={guardando}
            required
          />
        </label>

        <label style={campo}>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Unidad</span>
          <select
            id="producto-unidad"
            className="input"
            value={unidad}
            onChange={(e) => setUnidad(e.target.value as UnidadProducto)}
            disabled={guardando}
            required
          >
            {UNIDADES_PRODUCTO.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>

        <fieldset style={{ margin: 0, padding: 0, border: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <legend style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)", padding: 0 }}>
            Receta
          </legend>
          <p className="dialog-text" style={{ margin: 0 }}>
            Cantidad de cada ingrediente por {unidad}. Podés dejarla vacía y cargarla después.
          </p>

          {ingredientes.map((fila, i) => (
            <div
              key={i}
              style={{ display: "grid", gridTemplateColumns: "1fr 88px 96px auto", gap: 8, alignItems: "end" }}
            >
              <label style={campo}>
                {i === 0 && (
                  <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Ingrediente</span>
                )}
                <input
                  type="text"
                  className="input"
                  placeholder="ej. Harina"
                  value={fila.nombre}
                  onChange={(e) => cambiarIngrediente(i, { nombre: e.target.value })}
                  disabled={guardando}
                  aria-label={`ingrediente ${i + 1}`}
                />
              </label>
              <label style={campo}>
                {i === 0 && (
                  <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Cantidad</span>
                )}
                <input
                  type="number"
                  className="input"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  placeholder="0.035"
                  value={fila.cantidad}
                  onChange={(e) => cambiarIngrediente(i, { cantidad: e.target.value })}
                  disabled={guardando}
                  aria-label={`cantidad ${i + 1}`}
                />
              </label>
              <label style={campo}>
                {i === 0 && (
                  <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-secondary)" }}>Unidad</span>
                )}
                <select
                  className="input"
                  value={fila.unidad}
                  onChange={(e) => cambiarIngrediente(i, { unidad: e.target.value as UnidadIngrediente })}
                  disabled={guardando}
                  aria-label={`unidad ${i + 1}`}
                >
                  {UNIDADES_INGREDIENTE.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type="button"
                variant="text"
                size="sm"
                disabled={guardando || ingredientes.length === 1}
                onClick={() => setIngredientes((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`quitar ingrediente ${i + 1}`}
              >
                quitar
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon="add"
            disabled={guardando}
            onClick={() => setIngredientes((prev) => [...prev, vacio()])}
          >
            agregar ingrediente
          </Button>
        </fieldset>

        {error && (
          <p role="alert" className="field-error" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <Button type="button" variant="secondary" onClick={onClose} disabled={guardando}>
            cancelar
          </Button>
          <Button id="btn-guardar-producto" type="submit" variant="primary" disabled={guardando}>
            {guardando ? "guardando…" : "guardar producto"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
