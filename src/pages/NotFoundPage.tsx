import { Link } from "react-router-dom";
import { Ghost, Home, Dices } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 grid h-20 w-20 place-items-center rounded-3xl border border-white/[0.07] bg-white/[0.03]">
        <Ghost size={34} className="text-white/25" />
      </div>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
        404
      </h1>
      <p className="mt-2 text-sm text-white/40">
        Такой страницы нет. Возможно, игра переехала или ссылка устарела.
      </p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="btn-primary tap px-4 py-2.5">
          <Home size={15} /> На главную
        </Link>
        <Link to="/games" className="btn-ghost tap px-4 py-2.5">
          <Dices size={15} /> Каталог игр
        </Link>
      </div>
    </div>
  );
}
