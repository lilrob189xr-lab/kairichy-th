import Link from "next/link";
import { pawnTicket as pt } from "@/data/pawn-ticket";
import s from "./PawnTicketCard.module.css";

/** Home page and WE BUY link card to /pawn-ticket. The service is offered at both branches (owner-confirmed 2026-12-08). */
export default function PawnTicketCard() {
  return (
    <Link className={s.card} href={pt.path}>
      <span className={s.branch}>{pt.home.branchLabel}</span>
      <span className={s.title}>{pt.home.title}</span>
      <span className={s.body}>{pt.home.body}</span>
      <span className={s.cta}>{pt.home.cta} <span aria-hidden="true">→</span></span>
    </Link>
  );
}
