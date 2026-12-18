/** Foto de la Pasarela de clientes: una mascota usando un producto de la tienda. */
export type CustomerPhoto = {
  id: string;
  image: string;
  petName: string;
  /** Nombre del dueño, opcional (ej. "Camila R."). */
  ownerName: string;
  /** Comentario corto del cliente, opcional. */
  caption: string;
  /** Producto que aparece en la foto, opcional: la tarjeta enlaza a su ficha. */
  productId?: string;
  active: boolean;
};
