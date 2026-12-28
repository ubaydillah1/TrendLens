export interface CreatorSettings {
  id: string;
  user_id: string;
  niche: string;
  user_positioning: string;
  schedule_hour: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateCreatorSettingsRequest {
  niche: string;
  user_positioning: string;
  schedule_hour: number;
}
