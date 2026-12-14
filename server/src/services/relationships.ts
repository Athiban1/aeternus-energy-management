import { db } from '../config/database.js';
import { HttpError } from '../utils/http.js';
export async function checkPlantAsset(plantId: string, assetId?: string | null) {
  if (!(await db.solarPlant.findUnique({ where: { id: plantId }, select: { id: true } })))
    throw new HttpError(400, 'The selected plant does not exist');
  if (assetId) {
    const asset = await db.asset.findUnique({ where: { id: assetId }, select: { plantId: true } });
    if (!asset || asset.plantId !== plantId)
      throw new HttpError(400, 'The selected asset must belong to the selected plant');
  }
}
export const relations = {
  plant: { select: { id: true, name: true } },
  asset: { select: { id: true, name: true } },
} as const;
