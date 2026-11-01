export interface ITagProps {
  id: number;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateTagDto {
  name: string;
  slug?: string;
}

export interface IUpdateTagDto {
  name?: string;
  slug?: string;
}
