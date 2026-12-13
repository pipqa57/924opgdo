import { Link } from "react-router-dom";
import { Ghost, Home, Dices } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-[#FFA200]/25 bg-[#1B1E2B]">
        <Ghost size={28} className="text-[#FFA200]" />
      </div>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#F5F7FC]">
        404
      </h1>
      <p className="mt-2 text-sm text-[#8F96B2]">
        Такой страницы нет. Возможно, игра переехала или ссылка устарела.
      </p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="btn-primary tap py-2.5">
          <Home size={15} /> На главную
        </Link>
        <Link to="/games" className="btn-ghost tap py-2.5">
          <Dices size={15} /> Каталог игр
        </Link>
      </div>
    </div>
  );
}
