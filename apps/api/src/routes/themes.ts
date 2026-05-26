import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { themesTable } from "@formcraft/db";
import { ListThemesResponseItem } from "@formcraft/schemas";

const router: IRouter = Router();

router.get("/themes", async (req, res): Promise<void> => {
  const themes = await db.select().from(themesTable).orderBy(themesTable.name);
  res.json(themes.map((t) => ListThemesResponseItem.parse(t)));
});

export default router;

