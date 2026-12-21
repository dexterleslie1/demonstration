// 创建angular应用
angular.module('dropdownTreeDemo', ['angularjsDropdownTree'])

// 定义控制器
.controller('DropdownTreeController', function($scope) {
    // 示例数据
    $scope.treeData = [
        {
            name: '公司总部',
            children: [
                {
                    name: '研发部',
                    children: [
                        { name: '前端开发组' },
                        { name: '后端开发组' },
                        { name: '测试组' }
                    ]
                },
                {
                    name: '市场部',
                    children: [
                        { name: '线上营销组' },
                        { name: '线下营销组' }
                    ]
                },
                {
                    name: '财务部',
                    children: [
                        { name: '会计组' },
                        { name: '出纳组' }
                    ]
                },
                { name: '人力资源部' }
            ]
        },
        {
            name: '分公司',
            children: [
                {
                    name: '上海分公司',
                    children: [
                        { name: '销售部' },
                        { name: '客服部' }
                    ]
                },
                {
                    name: '北京分公司',
                    children: [
                        { name: '销售部' },
                        { name: '技术支持部' }
                    ]
                }
            ]
        }
    ];
    
    // 基本配置
    $scope.treeOptions = {
        data: $scope.treeData,
        settings: {
            displayProperty: 'name',
            childrenProperty: 'children',
            folderSelectable: true,
            selectionLimit: 0, // 0表示无限制
            closeOnBlur: true,
            foldersOpen: true,
            searchEnabled: false
        }
    };
    
    // 自定义配置
    $scope.customTreeOptions = {
        data: $scope.treeData,
        settings: {
            displayProperty: 'name',
            childrenProperty: 'children',
            folderSelectable: true,
            selectionLimit: 2, // 最多选择2个
            closeOnBlur: true,
            foldersOpen: false,
            searchEnabled: true,
            closeOnSelectionLimitReached: true
        }
    };
    
    // 选中的项目
    $scope.selectedItems = [];
    $scope.customSelectedItems = [];
});
