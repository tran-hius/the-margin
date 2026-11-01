export interface ICategoryProps {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateCategoryDto {
  name: string;
  slug?: string;
  description?: string | null;
}

export interface IUpdateCategoryDto {
  name?: string;
  slug?: string;
  description?: string | null;
}
