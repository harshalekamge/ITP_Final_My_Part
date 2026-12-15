// Knowledge Hub (Awareness Hub): ITP card list, now loaded from the merged API.
import React, { useEffect, useState } from "react";
import CardListMini from "../features/itp/CardAdminView/CardListMini";

export default function KnowledgeHub() {
  const [cards, setCards] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cards")
      .then((r) => r.json())
      .then((d) => setCards(d.Cards || []))
      .catch(() => setError("Could not load the Knowledge Hub right now."));
  }, []);

  return (
    <div className="scope-itp">
      {error && <p style={{ color: "crimson", textAlign: "center" }}>{error}</p>}
      <CardListMini cards={cards} />
    </div>
  );
}
