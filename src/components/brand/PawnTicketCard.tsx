import Link from "next/link";
import { pawnTicket as pt } from "@/data/pawn-ticket";
import s from "./PawnTicketCard.module.css";

/** Home page link card to /pawn-ticket. The service is offered only at RICHY GOLD, Naka branch. */
export default function PawnTicketCard() {
  return (
    <Link className={s.card} href={pt.path}>
      <span className={s.branch}>RICHY GOLD · สาขานาคา</span>
      <span className={s.title}>{pt.home.title}</span>
      <span className={s.body}>{pt.home.body}</span>
      <span className={s.cta}>{pt.home.cta} <span aria-hidden="true">→</span></span>
    </Link>
  );
}
