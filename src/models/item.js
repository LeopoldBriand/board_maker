export class Item {
    constructor(id, isRectangle) {
        this.id = String(id);
        this.title = id;
        this.isRectangle = isRectangle;
        this.children = [];
        this.size = 1;
        this.group = false;
        this.wood = 'Aucun';
    }
    addChild(isRectangle) {
        this.children.push(new Item(`${this.id}_${this.children.length}`, isRectangle));
        this.group = true;
        this.wood = 'Aucun';
        this.title = `${this.id} - Group`;
    }
    changeId(id) {
        this.id = id;
        if (this.wood = 'Aucun' && !this.group) {
            this.title = id;
        } else if (this.wood = 'Aucun' && this.group) {
            this.title = `${id} - ${this.wood}`;
        } else {
            this.title = `${this.id} - ${wood}`;
        }
    }
    changeWood(wood) {
        this.wood = wood;
        this.title = `${this.id} - ${wood}`;
    }
    split(type) {
        this.group = true;
        this.wood = 'Aucun';
        // TODO: Manage triangle from split type
        this.children.push(new Item(`${this.id}_1`, true));
        this.children.push(new Item(`${this.id}_2`, true));
    }
}

export const Wood = {
    'Aucun': {
        color: '#FFFFFF',
    },
    'Chene': {
        color: '#D8B589',
    },
    'Noyer': {
        color: '#725D3C',
    },
    'Merisier': {
        color: '#9E8266',
    },
    'Chataignier': {
        color: '#9D7153',
    },
    'Sapin': {
        color: '#FFF8DC',
    },
    'Sapelli': {
        color: '#8C4A2F',
    },
};